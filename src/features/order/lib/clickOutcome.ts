import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { ClickOutcome, OrderAnswer, OrderStatus } from "../types";
import { isPaymentLive, type OrderView } from "./orderView";
import { waitMs } from "./polling";
import { isTransferOpen } from "./transfer";

/** Whether a newer answer, or the time that passed, has made it old news. */
export function isOutdated(
	{ at, count, error, chosen }: ClickOutcome,
	{ order, count: answered }: OrderAnswer,
	now: number | null,
) {
	const isAnswered = answered > count;
	if (error === null) return isAnswered;
	// The transfer it was to start is there: the click got through, or another device's did
	if (chosen === "transfer" && isAnswered && isTransferOpen(order)) return true;
	if (isApiError(error, "PAYMENT_UNDER_WAY")) {
		return isAnswered && !isPaymentLive(order.paymentStatus);
	}
	const wait = waitMs(error);
	return wait > 0 && now !== null && now >= at + wait;
}

/** The API said that the buyer has paid, or is about to, which the status may not show yet. */
export function isUnderWay(
	outcome: ClickOutcome | null,
	{ transferDueDate }: OrderStatus,
) {
	if (!isApiError(outcome?.error, "PAYMENT_UNDER_WAY")) return false;
	// An online payment that's only open refuses a transfer the same way, and can be gone on with
	return outcome?.chosen !== "transfer" || transferDueDate !== null;
}

/** What the page says about a click that failed. */
export function clickErrorText(
	{ error, chosen }: ClickOutcome,
	{ pay }: OrderView,
	{ byInvitation }: OrderStatus,
) {
	if (isApiError(error, "BAD_GATEWAY")) return m.order_error_payment_service();
	const isKeptFromTransfer =
		chosen === "transfer" && isApiError(error, "PAYMENT_UNDER_WAY");
	if (!isKeptFromTransfer || pay !== "continue") return errorMessage(error);
	return byInvitation
		? m.order_invitation_error_online_open()
		: m.order_error_online_open();
}
