import { FESTIVAL_TIME_ZONE } from "#/lib/intl";
import type { OrderAnswer, OrderStatus } from "../types";
import { serverNow } from "./hold";

// Swedish writes a date the way the API does
const isoDay = new Intl.DateTimeFormat("sv-SE", {
	timeZone: FESTIVAL_TIME_ZONE,
	dateStyle: "short",
});

/** The order waits for the money of a transfer. */
export function isTransferOpen({
	status,
	paymentStatus,
	transferDueDate,
}: OrderStatus) {
	return (
		status === "awaiting_payment" &&
		paymentStatus === "open" &&
		transferDueDate !== null
	);
}

/** Whether `day` is over in Berlin `at` that moment. */
export function isDayOver(day: string, at: number) {
	return isoDay.format(at) > day;
}

/** The last day to pay by is over in Berlin; unknown without the server's clock. */
export function isPastDue(answer: OrderAnswer, now: number | null) {
	const { transferDueDate } = answer.order;
	const at = serverNow(answer, now) ?? answer.serverTime;
	if (transferDueDate === null || at === null) return false;
	return isDayOver(transferDueDate, at);
}
