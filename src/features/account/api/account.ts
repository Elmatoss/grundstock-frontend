import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { adminKeys } from "#/features/admin/api/keys";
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

/** After the session ended: nobody is signed in, and what only it could see is gone. */
export function forgetAccount(client: QueryClient) {
	client.setQueryData(accountKeys.session, null);
	client.removeQueries({ queryKey: adminKeys.all });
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
