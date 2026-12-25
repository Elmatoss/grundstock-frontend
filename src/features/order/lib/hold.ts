import type { OrderAnswer } from "../types";

/**
 * `ending`: the time seems to be up, but the API hasn't answered since. It may know better: the order
 * was paid on another device, or this one's clock has jumped.
 */
export type Hold = "running" | "ending" | "over";

/** Milliseconds by the server's clock; null without it, since the device's own may be wrong. */
export function timeLeft(
	{ order, serverTime, receivedAt }: OrderAnswer,
	now: number | null,
) {
	if (now === null || serverTime === null) return null;
	return Date.parse(order.reservedUntil) - (serverTime + now - receivedAt);
}

/** `refusedAfter`: the last answer before a click's CONFLICT, which the end of the hold can be behind. */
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
