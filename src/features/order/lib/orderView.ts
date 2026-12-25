import type { OrderStatus } from "../types";
import type { Hold } from "./hold";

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
	| "late"
	| "expired"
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
	/** Starts a payment, or goes back to the open one. */
	pay: "start" | "continue" | null;
	cancel: boolean;
	orderAgain: boolean;
	/** It can change without the buyer doing anything here, so the page keeps asking. */
	live: boolean;
}

export interface OrderContext {
	hold: Hold;
	/** The API just said that a payment is under way, which the status may not show yet. */
	isUnderWay: boolean;
	/** The page just loaded with an open payment, which may be paid without us knowing yet. */
	isConfirming: boolean;
}

function view(kind: OrderViewKind, rest: Partial<OrderView> = {}): OrderView {
	return {
		kind,
		pay: null,
		cancel: false,
		orderAgain: false,
		live: false,
		...rest,
	};
}

/** It can still become a paid one. */
export function isPaymentLive(status: OrderStatus["paymentStatus"]) {
	return status === "open" || status === "pending" || status === "authorized";
}

function reservedView({ totalCents }: OrderStatus, { hold }: OrderContext) {
	if (hold !== "running") return view("checking", { live: true });
	return view("reserved", {
		pay: totalCents > 0 ? "start" : null,
		cancel: true,
	});
}

function awaitingView(
	{ paymentStatus }: OrderStatus,
	{ hold, isUnderWay, isConfirming }: OrderContext,
) {
	if (hold === "ending") return view("checking", { live: true });
	if (isPaymentLive(paymentStatus)) {
		if (hold === "over") return view("late", { live: true });
		if (paymentStatus !== "open" || isUnderWay) {
			return view("payment_processing", { live: true });
		}
		if (isConfirming) return view("payment_confirming", { live: true });
		return view("payment_open", { pay: "continue", cancel: true, live: true });
	}
	if (hold === "over") {
		return view(paymentStatus === "paid" ? "expired_returned" : "expired", {
			orderAgain: true,
		});
	}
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

function cancelledView({ paymentStatus, refund }: OrderStatus) {
	const orderAgain = true;
	if (refund) return view("cancelled_refund", { orderAgain });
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

function expiredView({ paymentStatus, refund }: OrderStatus) {
	const orderAgain = true;
	if (refund) return view("expired_refund", { orderAgain });
	if (isPaymentLive(paymentStatus)) return view("late", { live: true });
	return view(paymentStatus === "paid" ? "expired_returned" : "expired", {
		orderAgain,
	});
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
			return expiredView(order);
		case "refunded":
			return view(order.refund ? "refunded_refund" : "refunded");
	}
}
