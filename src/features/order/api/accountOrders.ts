import { queryOptions } from "@tanstack/react-query";
import { askFor } from "#/features/account/api/account";
import { api } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { orderKeys } from "./order";

/** Every order the account placed, the newest first. */
export function accountOrdersQueryOptions(accountId: string) {
	return queryOptions({
		queryKey: orderKeys.ofAccount(accountId),
		queryFn: async ({ client }) =>
			unwrap(
				await askFor(client, accountId, (signal) =>
					api.GET("/account/order", { signal }),
				),
			),
		// Another tab may have signed out, or in as somebody else
		refetchOnWindowFocus: "always",
	});
}
