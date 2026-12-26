import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import { PAGE_SIZE } from "../types";
import { editionKeys, editionListQueryOptions } from "./editions";
import { adminKeys, readTimeout, SENT_ONCE } from "./keys";
import { userKeys } from "./users";

export type OrderSummary = Schemas["OrderSummaryDto"];
export type Order = Schemas["OrderDto"];
export type OrderPayment = Schemas["OrderPaymentDto"];
export type PaymentRefund = Schemas["PaymentRefundDto"];

export const orderKeys = {
	all: [...adminKeys.all, "orders"] as const,
	detail: (id: string) => [...orderKeys.all, id] as const,
};

// Longer than other changes: the API may ask Mollie three times, for 10 s each
const PAYMENT_TIMEOUT_MS = 45_000;

/** A page of an edition's orders, the newest first. `search` is a whole reference or address, or "". */
export const orderListQueryOptions = (
	editionId: string,
	{ search, offset }: { search: string; offset: number },
) =>
	queryOptions({
		queryKey: [...editionKeys.orders(editionId), { search, offset }],
		queryFn: async () =>
			unwrap(
				await api.GET("/edition/{id}/order", {
					params: {
						path: { id: editionId },
						query: { offset, limit: PAGE_SIZE, search: search || undefined },
					},
					signal: readTimeout(),
				}),
			),
	});

export const orderQueryOptions = (id: string) =>
	queryOptions({
		queryKey: orderKeys.detail(id),
		queryFn: async () =>
			unwrap(
				await api.GET("/order/{id}", {
					params: { path: { id } },
					signal: readTimeout(),
				}),
			),
	});

/** What an order's page shows. An id that isn't one gets a 400, which here means the same as a 404. */
export async function ensureOrder(client: QueryClient, id: string) {
	try {
		await Promise.all([
			client.ensureQueryData(orderQueryOptions(id)),
			client.ensureQueryData(editionListQueryOptions),
		]);
	} catch (error) {
		if (
			isApiError(error, "NOT_FOUND") ||
			isApiError(error, "VALIDATION_FAILED")
		)
			throw notFound();
		throw error;
	}
}

/**
 * Records that `order` was paid in full, `paidAt` or now by the API's clock. Without asking for the order
 * first: the API locks it and refuses a second payment (D76 is about what it would take twice).
 */
export const recordPaymentMutationOptions = ({
	id,
	editionId,
}: Pick<Order, "id" | "editionId">) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...orderKeys.detail(id), "record-payment"],
		// The answer holds addresses, and signing out only clears the queries
		gcTime: 0,
		mutationFn: async ({ paidAt }: { paidAt: string | undefined }) =>
			unwrap(
				await api.POST("/order/{id}/payment", {
					params: { path: { id } },
					body: { paidAt },
					signal: AbortSignal.timeout(PAYMENT_TIMEOUT_MS),
				}),
			),
		// Not if it's gone from the cache: whoever asked has signed out meanwhile
		onSuccess: (saved, _variables, _result, { client }) => {
			client.setQueryData<Order>(
				orderKeys.detail(id),
				(shown) => shown && saved,
			);
		},
		// After a failure as well, and not awaited: see editions.ts. A paid order moves what's sold, the
		// shifts' places and what the shop has left, and its holders get accounts.
		onSettled: (_data, _error, _variables, _result, { client }) => {
			for (const queryKey of [
				orderKeys.detail(id),
				editionKeys.orders(editionId),
				editionKeys.products(editionId),
				editionKeys.shifts(editionId),
				userKeys.all,
				shopKeys.all,
			]) {
				void client.invalidateQueries({ queryKey });
			}
		},
	});
