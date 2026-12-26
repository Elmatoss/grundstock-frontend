import { queryOptions } from "@tanstack/react-query";
import { waitMs } from "#/features/order/lib/polling";
import { api } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";

export const ticketKeys = {
	managed: (token: string) => ["ticket", "managed", token] as const,
};

// A phone in a crowd can hold a dead connection, which the browser gives up only after minutes
const TIMEOUT_MS = 15_000;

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
					signal: AbortSignal.timeout(TIMEOUT_MS),
				}),
			),
		staleTime: 60_000,
		// As long as the tab is open, also offline and after a while on another page
		gcTime: Number.POSITIVE_INFINITY,
		refetchOnWindowFocus: ({ state }) => mayAskAgain(state),
		refetchOnReconnect: ({ state }) => mayAskAgain(state),
	});
}
