import type { Order, OrderPayment, PaymentRefund } from "../api/orders";

/**
 * What a refund or chargeback did with its money. One that `never_left` says nothing about where the money
 * is: ours is called off when it's already going back another way.
 */
export type RefundState = "waiting" | "gone" | "came_back" | "never_left";

export function refundState({ status, movedAt }: PaymentRefund): RefundState {
	if (status === "failed" || status === "cancelled") {
		return movedAt ? "came_back" : "never_left";
	}
	return movedAt ? "gone" : "waiting";
}

/** A payment's status, except that `paid` says where its money is by now. */
export type PaymentState =
	| Exclude<OrderPayment["status"], "paid">
	| "received"
	| "partly_gone"
	| "going_back"
	| "gone";

function sumOf(refunds: readonly PaymentRefund[], state: RefundState) {
	return refunds
		.filter((refund) => refundState(refund) === state)
		.reduce((sum, { amountCents }) => sum + amountCents, 0);
}

/**
 * `paid` alone isn't enough: it stays when all the money has gone back, also when it never paid the order
 * (D67).
 */
export function paymentState({
	status,
	amountCents,
	refunds,
}: OrderPayment): PaymentState {
	if (status !== "paid") return status;
	const gone = sumOf(refunds, "gone");
	const waiting = sumOf(refunds, "waiting");
	if (gone + waiting === 0) return "received";
	if (gone >= amountCents) return "gone";
	if (gone + waiting >= amountCents) return "going_back";
	return gone > 0 ? "partly_gone" : "received";
}

/** What we still have of a payment that came in; below zero if more went back, twice for example. */
export function centsLeft({ amountCents, refunds }: OrderPayment) {
	return amountCents - sumOf(refunds, "gone");
}

/** Whether a payment came in without paying its order (D67). */
export function paidNothing(
	payment: Pick<OrderPayment, "status" | "method">,
	order: Pick<Order, "status" | "payments">,
) {
	if (payment.status !== "paid") return false;
	if (order.status !== "paid" && order.status !== "refunded") return true;
	// A payment recorded by hand is always the one that paid
	return (
		payment.method === "mollie" &&
		order.payments.some(
			({ method, status }) => method !== "mollie" && status === "paid",
		)
	);
}

/** What we still have of money that came in for an order without paying it. */
export function strayCents(order: Pick<Order, "status" | "payments">) {
	return order.payments
		.filter((payment) => paidNothing(payment, order))
		.reduce((sum, payment) => sum + Math.max(0, centsLeft(payment)), 0);
}
