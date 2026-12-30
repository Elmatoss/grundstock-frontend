import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { mayAsk } from "../lib/polling";
import type { OrderAccess, OrderAnswer, OrderStatus } from "../types";

export const orderKeys = {
	all: ["order"] as const,
	status: ({ reference, token }: OrderAccess) =>
		["order", "status", reference, token] as const,
	/** What only an account may see. It goes when the session does (`forgetAccount`). */
	ofAccounts: ["order", "account"] as const,
	ofAccount: (accountId: string) => ["order", "account", accountId] as const,
};

// A phone back from the banking app can hold a dead connection, which the browser gives up only
// after minutes. Starting a payment takes longer: the API asks Mollie first
const STATUS_TIMEOUT_MS = 15_000;
const CLICK_TIMEOUT_MS = 45_000;

async function readStatus(query: OrderAccess) {
	const result = await api.GET("/order/status", {
		params: { query },
		signal: AbortSignal.timeout(STATUS_TIMEOUT_MS),
	});
	const order = unwrap(result);
	const serverTime = Date.parse(result.response.headers.get("Date") ?? "");
	return {
		order,
		serverTime: Number.isNaN(serverTime) ? null : serverTime,
		receivedAt: Date.now(),
	};
}

/**
 * The API reads the order, then its payments. One paid in between answers with its old status and the
 * new payment, which reads like money that went back.
 */
function maybeReadWhilePaid({ status, paymentStatus, refund }: OrderStatus) {
	if (status === "awaiting_payment") {
		return paymentStatus === "paid" || refund !== null;
	}
	return (
		(status === "cancelled" || status === "expired") &&
		paymentStatus === "paid" &&
		refund === null
	);
}

/** Browser only: the API limits requests by IP, and the Worker's would be everyone's. */
export function orderStatusQueryOptions(access: OrderAccess) {
	const queryKey = orderKeys.status(access);
	return queryOptions({
		queryKey,
		queryFn: async ({ client }): Promise<OrderAnswer> => {
			const first = await readStatus(access);
			const answer = maybeReadWhilePaid(first.order)
				? await readStatus(access)
				: first;
			const previous = client.getQueryData<OrderAnswer>(queryKey);
			return {
				...answer,
				count: (previous?.count ?? 0) + 1,
				isOpenSinceFirst:
					answer.order.paymentStatus === "open" &&
					(previous?.isOpenSinceFirst ?? true),
			};
		},
		refetchOnWindowFocus: ({ state }) => mayAsk(state),
		refetchOnReconnect: ({ state }) => mayAsk(state),
	});
}

// networkMode "always": offline, a click fails right away instead of being sent whenever the
// connection is back

/** Answers Mollie's page to pay on, the same one while it's open (D55), a transfer's for either method. */
export const payOrderMutationOptions = mutationOptions({
	mutationKey: [...orderKeys.all, "pay"],
	networkMode: "always",
	mutationFn: async (body: Schemas["OrderPayDto"]) =>
		unwrap(
			await api.POST("/order/pay", {
				body,
				signal: AbortSignal.timeout(CLICK_TIMEOUT_MS),
			}),
		),
});

export const cancelOrderMutationOptions = mutationOptions({
	mutationKey: [...orderKeys.all, "cancel"],
	networkMode: "always",
	mutationFn: async (body: OrderAccess) =>
		unwrap(
			await api.POST("/order/cancel", {
				body,
				signal: AbortSignal.timeout(CLICK_TIMEOUT_MS),
			}),
		),
});
