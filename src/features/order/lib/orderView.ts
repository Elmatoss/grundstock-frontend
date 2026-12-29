import type { OrderStatus } from "../types";
import type { Hold } from "./hold";
import { isTransferOpen } from "./transfer";

export type OrderViewKind =
	| "reserved"
	| "checking"
	| "payment_confirming"
	| "payment_open"
	| "payment_processing"
	| "payment_cancelled"
	| "payment_expired"
	| "payment_failed"
	| "payment_returned"
	| "transfer_waiting"
	| "transfer_overdue"
	| "transfer_expired"
	| "transfer_cancelled"
	| "late"
	| "expired"
	| "expired_sold_out"
	| "expired_returned"
	| "expired_refund"
	| "paid"
	| "paid_open"
	| "paid_processing"
	| "paid_refund"
	| "cancelled"
	| "cancelled_open"
	| "cancelled_processing"
	| "cancelled_returned"
	| "cancelled_refund"
	| "refunded"
	| "refunded_refund";

export interface OrderView {
	kind: OrderViewKind;
	/** Starts a payment, or goes back to the open one: a transfer's page only has its bank details. */
	pay: "start" | "continue" | "bank_details" | null;
	cancel: boolean;
	orderAgain: boolean;
	/** It can change without the buyer doing anything here, so the page keeps asking. */
	live: boolean;
	/** It can change too, but over days: the buyer asks, not the page. */
	checkable: boolean;
}

export interface OrderContext {
	hold: Hold;
	/** The API just said that a payment is under way, which the status may not show yet. */
	isUnderWay: boolean;
	/** The page just loaded with an open payment, which may be paid without us knowing yet. */
	isConfirming: boolean;
	/** The last day to pay its transfer by is over. */
	isPastDue: boolean;
	/** The API just said that the time ran out and someone else has the places. */
	isSoldOut: boolean;
}

function view(kind: OrderViewKind, rest: Partial<OrderView> = {}): OrderView {
	return {
		kind,
		pay: null,
		cancel: false,
		orderAgain: false,
		live: false,
		checkable: false,
		...rest,
	};
}

/** It can still become a paid one. */
export function isPaymentLive(status: OrderStatus["paymentStatus"]) {
	return status === "open" || status === "pending" || status === "authorized";
}

/** A transfer that no money has come of, as far as we know. */
function isUnpaidTransfer({ paymentStatus, transferDueDate }: OrderStatus) {
	return (
		transferDueDate !== null &&
		paymentStatus !== "pending" &&
		paymentStatus !== "authorized" &&
		paymentStatus !== "paid"
	);
}

function reservedView({ totalCents }: OrderStatus, { hold }: OrderContext) {
	if (hold !== "running") return view("checking", { live: true });
	return view("reserved", {
		pay: totalCents > 0 ? "start" : null,
		cancel: true,
	});
}

function awaitingView(order: OrderStatus, context: OrderContext) {
	const { paymentStatus } = order;
	const { hold, isUnderWay, isConfirming, isPastDue } = context;
	if (hold === "ending") return view("checking", { live: true });
	if (isTransferOpen(order) && !isUnderWay) {
		if (hold === "over") return view("transfer_overdue", { checkable: true });
		return isPastDue
			? view("transfer_overdue", { cancel: true, checkable: true })
			: view("transfer_waiting", {
					pay: "bank_details",
					cancel: true,
					checkable: true,
				});
	}
	if (isPaymentLive(paymentStatus)) {
		if (hold === "over") return view("late", { live: true });
		if (paymentStatus !== "open" || isUnderWay) {
			return view("payment_processing", { live: true });
		}
		if (isConfirming) return view("payment_confirming", { live: true });
		return view("payment_open", { pay: "continue", cancel: true, live: true });
	}
	// A transfer's end takes the order with it, which the next answer shows
	if (order.transferDueDate !== null) return view("checking", { live: true });
	if (hold === "over") return endedView(order, context);
	const again = { pay: "start", cancel: true } as const;
	switch (paymentStatus) {
		case "cancelled":
			return view("payment_cancelled", again);
		case "expired":
			return view("payment_expired", again);
		case "failed":
			return view("payment_failed", again);
		case "paid":
			// Not paid: that money went back before the API recorded it (D67)
			return view("payment_returned", again);
		default:
			return view("reserved", again);
	}
}

function paidView({ paymentStatus, refund }: OrderStatus) {
	if (refund) return view("paid_refund");
	if (paymentStatus === "open") return view("paid_open");
	return view(isPaymentLive(paymentStatus) ? "paid_processing" : "paid");
}

function cancelledView(order: OrderStatus) {
	const { paymentStatus, refund } = order;
	const orderAgain = true;
	if (refund) return view("cancelled_refund", { orderAgain });
	if (isUnpaidTransfer(order))
		return view("transfer_cancelled", { orderAgain });
	if (paymentStatus === "open") {
		return view("cancelled_open", { orderAgain, live: true });
	}
	if (isPaymentLive(paymentStatus)) {
		return view("cancelled_processing", { orderAgain, live: true });
	}
	return view(paymentStatus === "paid" ? "cancelled_returned" : "cancelled", {
		orderAgain,
	});
}

/** Its time is up, and no payment can still arrive. */
function endedView(
	{ paymentStatus }: OrderStatus,
	{ isSoldOut }: OrderContext,
) {
	const orderAgain = true;
	if (paymentStatus === "paid") return view("expired_returned", { orderAgain });
	return view(isSoldOut ? "expired_sold_out" : "expired", { orderAgain });
}

function expiredView(order: OrderStatus, context: OrderContext) {
	const orderAgain = true;
	if (order.refund) return view("expired_refund", { orderAgain });
	if (isUnpaidTransfer(order)) return view("transfer_expired", { orderAgain });
	if (isPaymentLive(order.paymentStatus)) return view("late", { live: true });
	return endedView(order, context);
}

/** What the page says and offers. Only the order's own status makes it "paid". */
export function orderView(order: OrderStatus, context: OrderContext) {
	switch (order.status) {
		case "reserved":
			return reservedView(order, context);
		case "awaiting_payment":
			return awaitingView(order, context);
		case "paid":
			return paidView(order);
		case "cancelled":
			return cancelledView(order);
		case "expired":
			return expiredView(order, context);
		case "refunded":
			return view(order.refund ? "refunded_refund" : "refunded");
	}
}
