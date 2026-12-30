import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { adminKeys, readTimeout } from "#/features/admin/api/keys";
import { orderKeys } from "#/features/order/api/order";
import { ticketKeys } from "#/features/ticket/api/ticket";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";

export type Account = Schemas["AccountDto"];

export const accountKeys = {
	session: ["account"] as const,
};

/**
 * Who this browser is signed in as, or null. Browser only: the session cookie
 * belongs to the API's host, so a server render would always see "signed out".
 */
export const accountQueryOptions = queryOptions({
	queryKey: accountKeys.session,
	queryFn: async (): Promise<Account | null> => {
		const result = await api.GET("/account");
		// Not a failure: the answer "nobody is signed in"
		if (result.response.status === 401) return null;
		return unwrap(result);
	},
	staleTime: 60 * 1000,
});

/** After a call that signed this browser in (login, every mailed link that does): who it is now. */
export function refreshAccount(client: QueryClient) {
	return client.fetchQuery({ ...accountQueryOptions, staleTime: 0 });
}

const ONLY_SIGNED_IN = [
	adminKeys.all,
	ticketKeys.ofAccounts,
	orderKeys.ofAccounts,
];

function forgetWhatItSaw(client: QueryClient) {
	for (const queryKey of ONLY_SIGNED_IN) client.removeQueries({ queryKey });
}

/** After the session ended: nobody is signed in, and what only it could see is gone. */
export function forgetAccount(client: QueryClient) {
	client.setQueryData(accountKeys.session, null);
	forgetWhatItSaw(client);
}

/**
 * What the API answers for the account the page shows. Another tab may have signed in as somebody else
 * since, and the answer doesn't say whose it is. Sent together, both requests carry the same session.
 */
export async function askFor<Result extends { response: Response }>(
	client: QueryClient,
	accountId: string,
	ask: (signal: AbortSignal) => Promise<Result>,
): Promise<Result> {
	const signal = readTimeout();
	const answer = ask(signal);
	// Whose session it is counts even if this hangs or fails
	answer.catch(() => {});
	const current = unwrap(await api.GET("/account", { signal }));
	if (current.id !== accountId) {
		const shown = client.getQueryData<Account | null>(accountKeys.session);
		if (shown?.id === accountId) {
			forgetWhatItSaw(client);
			client.setQueryData(accountKeys.session, current);
		} else {
			// This tab has signed out meanwhile, or knows already and shows the other account's
			client.removeQueries({ queryKey: ticketKeys.ofAccount(accountId) });
			client.removeQueries({ queryKey: orderKeys.ofAccount(accountId) });
		}
		throw new Error("Signed in as somebody else");
	}
	return answer;
}

// Ends the account's other sessions; this browser stays signed in
export const changePasswordMutationOptions = mutationOptions({
	mutationKey: ["account", "password"],
	mutationFn: async (body: Schemas["PasswordUpdateDto"]) =>
		unwrap(await api.PUT("/account/password", { body })),
});

// 202: nothing changes until the link mailed to the new address is used
export const requestEmailChangeMutationOptions = mutationOptions({
	mutationKey: ["account", "email-change"],
	mutationFn: async (body: Schemas["EmailChangeCreateDto"]) =>
		unwrap(await api.POST("/account/email-change", { body })),
});

// Like logging out, the caller forgets the account once it has left /konto
export const deleteAccountMutationOptions = mutationOptions({
	mutationKey: ["account", "delete"],
	mutationFn: async (body: Schemas["AccountDeleteDto"]) =>
		unwrap(await api.DELETE("/account", { body })),
});
