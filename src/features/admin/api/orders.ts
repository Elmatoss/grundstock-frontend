import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import {
	forgetLostResend,
	keepLostResend,
	readLostResend,
} from "../lib/lostResend";
import { hasNewMails } from "../lib/orderMails";
import { mayHaveBeenSent } from "../lib/resendRefusal";
import { PAGE_SIZE } from "../types";
import { editionKeys, editionListQueryOptions } from "./editions";
import { adminKeys, readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, NotSentError } from "./lists";
import { userKeys } from "./users";

export type OrderSummary = Schemas["OrderSummaryDto"];
export type Order = Schemas["OrderDto"];
export type OrderPayment = Schemas["OrderPaymentDto"];
export type PaymentRefund = Schemas["PaymentRefundDto"];
export type OrderMail = Schemas["OrderMailDto"];

export const orderKeys = {
	all: [...adminKeys.all, "orders"] as const,
	detail: (id: string) => [...orderKeys.all, id] as const,
};

// Longer than other changes: the API may ask Mollie three times, for 10 s each
const PAYMENT_TIMEOUT_MS = 45_000;

interface OrderFilter {
	/** A whole reference or address, or "". */
	search: string;
	/** Only the orders that wait for a bank transfer. */
	openTransfer: boolean;
	offset: number;
}

/** A page of an edition's orders, the newest first. */
export const orderListQueryOptions = (
	editionId: string,
	{ search, openTransfer, offset }: OrderFilter,
) =>
	queryOptions({
		queryKey: [
			...editionKeys.orders(editionId),
			{ search, openTransfer, offset },
		],
		queryFn: async () =>
			unwrap(
				await api.GET("/edition/{id}/order", {
					params: {
						path: { id: editionId },
						query: {
							offset,
							limit: PAGE_SIZE,
							search: search || undefined,
							openTransfer: openTransfer || undefined,
						},
					},
					signal: readTimeout(),
				}),
			),
	});

const getOrder = async (id: string) =>
	unwrap(
		await api.GET("/order/{id}", {
			params: { path: { id } },
			signal: readTimeout(),
		}),
	);

export const orderQueryOptions = (id: string) =>
	queryOptions({
		queryKey: orderKeys.detail(id),
		queryFn: () => getOrder(id),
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

/** Cancels `order` while it waits for a bank transfer, which the API then ends at Mollie (D82). */
export const cancelTransferMutationOptions = ({
	id,
	editionId,
}: Pick<Order, "id" | "editionId">) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...orderKeys.detail(id), "cancel-transfer"],
		// See above
		gcTime: 0,
		mutationFn: async () =>
			unwrap(
				await api.POST("/order/{id}/cancellation", {
					params: { path: { id } },
					signal: AbortSignal.timeout(PAYMENT_TIMEOUT_MS),
				}),
			),
		onSuccess: (saved, _variables, _result, { client }) => {
			client.setQueryData<Order>(
				orderKeys.detail(id),
				(shown) => shown && saved,
			);
		},
		// After a failure as well: its places are free again, or it no longer waits
		onSettled: (_data, _error, _variables, _result, { client }) => {
			for (const queryKey of [
				orderKeys.detail(id),
				editionKeys.orders(editionId),
				editionKeys.products(editionId),
				editionKeys.shifts(editionId),
				shopKeys.all,
			]) {
				void client.invalidateQueries({ queryKey });
			}
		},
	});

interface ResendInput {
	/** Only if the buyer's address has to be corrected. */
	email: string | undefined;
	/** The buyer's address as the dialog showed it. */
	buyerEmail: string | null;
	/** The order's mails when the dialog opened, by id. */
	seen: readonly string[];
}

/**
 * Sends a paid order's tickets again. The API would do it twice, and the second time kills the links just
 * mailed: so not if there are mails that weren't `seen` yet (D76), and a try that got no answer is kept.
 */
export const resendTicketsMutationOptions = ({
	id,
	editionId,
}: Pick<Order, "id" | "editionId">) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...orderKeys.detail(id), "resend-tickets"],
		// See above: both the address and the answer
		gcTime: 0,
		mutationFn: async (
			{ email, buyerEmail, seen }: ResendInput,
			{ client },
		) => {
			const isFirstTry = readLostResend(id) === null;
			if (isFirstTry) keepLostResend(id, seen);
			try {
				const current = await askFirst(client, orderKeys.detail(id), () =>
					getOrder(id),
				);
				if (hasNewMails(seen, current)) throw new NotSentError("exists");
				const now = current.buyer.email;
				// Once the account is deleted, the API says so itself
				if (!email && now && now !== buyerEmail) {
					throw new NotSentError("changed");
				}
				const saved = unwrap(
					await api.POST("/order/{id}/confirmation", {
						params: { path: { id } },
						body: { email },
						signal: writeTimeout(),
					}),
				);
				forgetLostResend(id);
				return saved;
			} catch (error) {
				// An earlier try can still have gone out, however this one ended
				if (isFirstTry && !mayHaveBeenSent(error)) forgetLostResend(id);
				throw error;
			}
		},
		onSuccess: (saved, _variables, _result, { client }) => {
			client.setQueryData<Order>(
				orderKeys.detail(id),
				(shown) => shown && saved,
			);
		},
		// After a failure as well: a corrected address moves the order to another account, maybe a new one
		onSettled: (_data, _error, _variables, _result, { client }) => {
			for (const queryKey of [
				orderKeys.detail(id),
				editionKeys.orders(editionId),
				userKeys.all,
			]) {
				void client.invalidateQueries({ queryKey });
			}
		},
	});
