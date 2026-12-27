/**
 * The mails an order had when its tickets were sent again, by id, kept in this tab until it's known how that
 * went. Without it, a page that's opened again would take the mails just sent for old ones.
 */
const keyOf = (orderId: string) => `gs_admin_resend:${orderId}`;

/** As text, the same as long as nothing changes; null when nothing is open. */
export function readLostResend(orderId: string): string | null {
	try {
		return sessionStorage.getItem(keyOf(orderId));
	} catch {
		return null;
	}
}

export function keepLostResend(orderId: string, mailIds: readonly string[]) {
	try {
		sessionStorage.setItem(keyOf(orderId), mailIds.join());
	} catch {
		// Browsers can forbid it: only the open dialog knows then
	}
}

export function forgetLostResend(orderId: string) {
	try {
		sessionStorage.removeItem(keyOf(orderId));
	} catch {
		// See above
	}
}
