import { useSyncExternalStore } from "react";
import { readLostResend } from "../lib/lostResend";

// Only this page's own mutation and clicks change it, and both render anew
const subscribe = () => () => {};

/** The ids of the mails an order had when it was sent again, while nobody knows how that went; else null. */
export function useLostResend(orderId: string): string[] | null {
	const kept = useSyncExternalStore(
		subscribe,
		() => readLostResend(orderId),
		() => null,
	);
	return kept === null ? null : kept.split(",");
}
