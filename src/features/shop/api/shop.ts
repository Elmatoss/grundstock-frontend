import { mutationOptions, queryOptions } from "@tanstack/react-query";
import type { Account } from "#/features/account/api/account";
import { api } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import { nextCheckMs } from "../lib/sale";
import type { OrderBody, ProductsAnswer, ShiftRequirement } from "../types";

export const shopKeys = {
	all: ["shop"] as const,
	products: ["shop", "products"] as const,
	shifts: (requirement: ShiftRequirement) =>
		["shop", "shifts", requirement] as const,
	order: ["shop", "order"] as const,
};

const ORDER_TIMEOUT_MS = 45_000;
const LIST_TIMEOUT_MS = 15_000;

/** The order was never sent. */
export class NotOrderedError extends Error {
	override readonly name = "NotOrderedError";
	readonly reason: "other_account" | "account_unknown";

	constructor(reason: NotOrderedError["reason"], options?: ErrorOptions) {
		super(reason, options);
		this.reason = reason;
	}
}

interface OrderRequest {
	body: OrderBody;
	/** Who the page says is ordering; null for a guest. */
	accountId: string | null;
}

/**
 * What the shop lists, or null while no edition is published. Browser only, like the shifts: what's
 * left has to be fresh, and a limit by IP would count every visitor as the Worker's.
 */
export const shopProductsQueryOptions = queryOptions({
	queryKey: shopKeys.products,
	queryFn: async (): Promise<ProductsAnswer | null> => {
		const result = await api.GET("/product", {
			signal: AbortSignal.timeout(LIST_TIMEOUT_MS),
		});
		if (result.response.status === 404) return null;
		const products = unwrap(result);
		const receivedAt = Date.now();
		const serverTime = Date.parse(result.response.headers.get("Date") ?? "");
		return {
			products,
			serverTime: Number.isNaN(serverTime) ? receivedAt : serverTime,
			receivedAt,
			spread: Math.random(),
		};
	},
	refetchInterval: ({ state }) =>
		state.data ? nextCheckMs(state.data, Date.now()) : false,
});

export function shiftsQueryOptions(requirement: ShiftRequirement) {
	return queryOptions({
		queryKey: shopKeys.shifts(requirement),
		queryFn: async () =>
			unwrap(
				await api.GET("/shift", {
					params: { query: { requirement } },
					signal: AbortSignal.timeout(LIST_TIMEOUT_MS),
				}),
			),
	});
}

/** The order goes to whoever is signed in, which another tab may have changed since the page asked. */
async function checkAccount(accountId: string, signal: AbortSignal) {
	let account: Account;
	try {
		account = unwrap(await api.GET("/account", { signal }));
	} catch (cause) {
		if (isApiError(cause, "UNAUTHENTICATED")) throw cause;
		throw new NotOrderedError("account_unknown", { cause });
	}
	if (account.id !== accountId) throw new NotOrderedError("other_account");
}

/**
 * Only this answer holds the order's access token. Never sent again by itself: without an answer, the
 * order may have been placed all the same.
 */
export const createOrderMutationOptions = mutationOptions({
	mutationKey: shopKeys.order,
	networkMode: "always",
	retry: false,
	mutationFn: async ({ body, accountId }: OrderRequest) => {
		const signal = AbortSignal.timeout(ORDER_TIMEOUT_MS);
		if (accountId !== null) await checkAccount(accountId, signal);
		return unwrap(await api.POST("/order", { body, signal }));
	},
});

/** Whether the order may have been placed although no answer says so. */
export function isOutcomeUnknown(error: unknown) {
	if (error instanceof NotOrderedError) return false;
	return !isApiError(error) || error.status >= 500;
}
