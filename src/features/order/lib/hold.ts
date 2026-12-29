import type { OrderAnswer } from "../types";

/**
 * `ending`: the time seems to be up, but the API hasn't answered since. It may know better: the order
 * was paid on another device, or this one's clock has jumped.
 */
export type Hold = "running" | "ending" | "over";

/** The server's clock now; null without it, since the device's own may be wrong. */
export function serverNow(
	{ serverTime, receivedAt }: Pick<OrderAnswer, "serverTime" | "receivedAt">,
	now: number | null,
) {
	if (now === null || serverTime === null) return null;
	return serverTime + now - receivedAt;
}

/** Milliseconds by the server's clock. */
export function timeLeft(answer: OrderAnswer, now: number | null) {
	const at = serverNow(answer, now);
	return at === null ? null : Date.parse(answer.order.reservedUntil) - at;
}

/** `refusedAfter`: the last answer before a click's refusal, which the end of the hold can be behind. */
export function holdOf(
	answer: OrderAnswer,
	now: number | null,
	refusedAfter: number | null,
): Hold {
	const { order, serverTime, count } = answer;
	const isRefused = refusedAfter !== null;
	if (isRefused && count <= refusedAfter) return "ending";
	if (serverTime === null) return isRefused ? "over" : "running";
	if (serverTime >= Date.parse(order.reservedUntil)) return "over";
	const msLeft = timeLeft(answer, now);
	return msLeft !== null && msLeft <= 0 ? "ending" : "running";
}
