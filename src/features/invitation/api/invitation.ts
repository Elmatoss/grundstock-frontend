import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { api } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";

export const invitationKeys = {
	open: (token: string) => ["invitation", "open", token] as const,
	order: ["invitation", "order"] as const,
};

const LOAD_TIMEOUT_MS = 15_000;
const ORDER_TIMEOUT_MS = 45_000;

/**
 * Browser only, like every page behind a mailed link (D69). Those share 20 requests in 15 minutes per IP,
 * so this asks once, and again only when the invitee does something.
 */
export function openInvitationQueryOptions(token: string) {
	return queryOptions({
		queryKey: invitationKeys.open(token),
		queryFn: async () =>
			unwrap(
				await api.GET("/invitation", {
					params: { query: { token } },
					signal: AbortSignal.timeout(LOAD_TIMEOUT_MS),
				}),
			),
		networkMode: "always",
		staleTime: Number.POSITIVE_INFINITY,
		retry: false,
		retryOnMount: false,
		refetchOnMount: false,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
	});
}

interface InvitationOrder {
	token: string;
	expectedTotalCents: number;
}

/** Only this answer holds the order's access token. Never sent again by itself, like the shop's. */
export const orderByInvitationMutationOptions = mutationOptions({
	mutationKey: invitationKeys.order,
	networkMode: "always",
	retry: false,
	mutationFn: async (order: InvitationOrder) =>
		unwrap(
			await api.POST("/invitation/order", {
				body: { ...order, termsAccepted: true },
				signal: AbortSignal.timeout(ORDER_TIMEOUT_MS),
			}),
		),
});
