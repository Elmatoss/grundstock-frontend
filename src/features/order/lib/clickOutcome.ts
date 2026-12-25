import { isApiError } from "#/lib/api/errors";
import type { ClickOutcome, OrderAnswer } from "../types";
import { isPaymentLive } from "./orderView";
import { waitMs } from "./polling";

/** Whether a newer answer, or the time that passed, has made it old news. */
export function isOutdated(
	{ at, count, error }: ClickOutcome,
	{ order, count: answered }: OrderAnswer,
	now: number | null,
) {
	const isAnswered = answered > count;
	if (error === null) return isAnswered;
	if (isApiError(error, "PAYMENT_UNDER_WAY")) {
		return isAnswered && !isPaymentLive(order.paymentStatus);
	}
	const wait = waitMs(error);
	return wait > 0 && now !== null && now >= at + wait;
}
