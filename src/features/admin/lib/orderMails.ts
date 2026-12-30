import type { Order } from "../api/orders";

/** Whether the order has mails that aren't in `seen`, by id. Old ones can be gone meanwhile. */
export function hasNewMails(
	seen: readonly string[],
	{ mails }: Pick<Order, "mails">,
) {
	return mails.some(({ id }) => !seen.includes(id));
}

/**
 * The address the buyer's has to be corrected to; undefined if it stays the same one, which the API
 * compares in lower case, too.
 */
export function correctedEmail(
	typed: string,
	{ email }: Pick<Order["buyer"], "email">,
): string | undefined {
	const wanted = typed.trim();
	const isSame = wanted.toLowerCase() === email?.toLowerCase();
	return wanted === "" || isSame ? undefined : wanted;
}
