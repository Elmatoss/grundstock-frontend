import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { askFor } from "#/features/account/api/account";
import { api } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { ticketKeys } from "./ticket";

export async function listAccountTickets(
	client: QueryClient,
	accountId: string,
) {
	return unwrap(
		await askFor(client, accountId, (signal) =>
			api.GET("/account/ticket", { signal }),
		),
	);
}

/** The tickets the account holds and those it ordered for others, until their edition is over. */
export function accountTicketsQueryOptions(accountId: string) {
	return queryOptions({
		queryKey: ticketKeys.ofAccount(accountId),
		queryFn: ({ client }) => listAccountTickets(client, accountId),
		// Another tab may have signed out, or in as somebody else
		refetchOnWindowFocus: "always",
	});
}
