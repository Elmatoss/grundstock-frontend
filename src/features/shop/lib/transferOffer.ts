import type { EditionAnswer } from "../types";

/** Whether orders can still be paid by bank transfer, by the server's clock; not while that's unknown. */
export function isTransferOffered(
	answer: EditionAnswer | null | undefined,
	now: number | null,
) {
	const transferEndsAt = answer?.edition.transferEndsAt;
	if (!answer || !transferEndsAt) return false;
	const { serverTime, receivedAt } = answer;
	const serverNow = now === null ? serverTime : serverTime + now - receivedAt;
	return Date.parse(transferEndsAt) > serverNow;
}
