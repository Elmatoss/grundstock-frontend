import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { type Account, accountQueryOptions } from "../api/account";

const ORIGIN = "https://grundstock.invalid";

/**
 * The login's `redirect` target, if it's a path on this site. Anything else —
 * another origin, `//host`, `/\host`, a path that only becomes another origin
 * once the browser drops tabs and newlines from it — is dropped, so the login
 * can't be used to forward to someone else's page.
 */
export function safeRedirect(value: unknown): string | undefined {
	if (typeof value !== "string" || !value.startsWith("/")) return undefined;
	try {
		const url = new URL(value, ORIGIN);
		if (url.origin !== ORIGIN) return undefined;
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return undefined;
	}
}

/** The signed-in account, or a redirect to the login that comes back here. */
export async function requireAccount(
	queryClient: QueryClient,
	location: { href: string },
): Promise<Account> {
	const account = await queryClient.ensureQueryData(accountQueryOptions);
	if (!account) {
		throw redirect({
			to: "/konto/anmelden",
			search: { redirect: safeRedirect(location.href) },
		});
	}
	return account;
}

export function requireAdmin(account: Account) {
	if (account.role !== "admin") throw redirect({ to: "/konto" });
}
