import { mutationOptions, queryOptions } from "@tanstack/react-query";
import {
	readTimeout,
	SENT_ONCE,
	writeTimeout,
} from "#/features/admin/api/keys";
import { waitMs } from "#/features/order/lib/polling";
import { api } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import type { HolderNames, TicketAccess } from "../types";

export const ticketKeys = {
	byLinks: ["ticket", "managed"] as const,
	managed: (token: string) => ["ticket", "managed", token] as const,
	/** What only an account may see. It goes when the session does (`forgetAccount`). */
	ofAccounts: ["ticket", "account"] as const,
	ofAccount: (accountId: string) => ["ticket", "account", accountId] as const,
	change: ["ticket", "change"] as const,
	lookup: ["ticket", "lookup"] as const,
	rename: ["ticket", "rename"] as const,
};

/** The link is unknown, was replaced, or its edition is over: asking again won't help. */
export function isDeadLink(error: unknown) {
	return (
		isApiError(error, "INVALID_TOKEN") || isApiError(error, "VALIDATION_FAILED")
	);
}

function mayAskAgain({
	error,
	errorUpdatedAt,
}: {
	error: unknown;
	errorUpdatedAt: number;
}) {
	return !isDeadLink(error) && Date.now() >= errorUpdatedAt + waitMs(error);
}

/** Browser only: the API limits requests by IP, and the Worker's would be everyone's (D69). */
export function managedTicketQueryOptions(token: string) {
	return queryOptions({
		queryKey: ticketKeys.managed(token),
		queryFn: async () =>
			unwrap(
				await api.GET("/ticket/manage", {
					params: { query: { token } },
					// A phone in a crowd can hold a dead connection, which the browser gives up only after minutes
					signal: readTimeout(),
				}),
			),
		staleTime: 60_000,
		// As long as the tab is open, also offline and after a while on another page
		gcTime: Number.POSITIVE_INFINITY,
		// A dead link's ticket stays cached: only the error keeps it from being shown
		refetchOnMount: ({ state }) => mayAskAgain(state),
		refetchOnWindowFocus: ({ state }) => mayAskAgain(state),
		refetchOnReconnect: ({ state }) => mayAskAgain(state),
	});
}

/**
 * A mutation, not a query, so that neither the code nor the address becomes a key. Never sent again by
 * itself: there are 10 tries in 15 minutes.
 */
export const lookupTicketMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: ticketKeys.lookup,
	gcTime: 0,
	mutationFn: async (body: TicketAccess) =>
		unwrap(await api.POST("/ticket/lookup", { body, signal: readTimeout() })),
});

/** Code and address change the name only (D90). It counts as a try, too. */
export const renameHolderMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: ticketKeys.rename,
	gcTime: 0,
	mutationFn: async (body: TicketAccess & HolderNames) =>
		unwrap(
			await api.PUT("/ticket/lookup/holder", { body, signal: writeTimeout() }),
		),
	onSuccess: (_data, _names, _result, { client }) => {
		void client.invalidateQueries({ queryKey: ticketKeys.byLinks });
	},
});
