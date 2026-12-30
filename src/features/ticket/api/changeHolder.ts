import {
	mutationOptions,
	type QueryClient,
	type QueryKey,
} from "@tanstack/react-query";
import { SENT_ONCE, writeTimeout } from "#/features/admin/api/keys";
import { askFirst, NotSentError } from "#/features/admin/api/lists";
import { orderKeys } from "#/features/order/api/order";
import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { api } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import type { AccountTicket, HolderChange, ManagedTicket } from "../types";
import { listAccountTickets } from "./accountTickets";
import { ticketKeys } from "./ticket";

/** The keys of the ticket's copies by its links. One that's still loading may be of any ticket. */
function copiesByLinks(
	client: QueryClient,
	{ code }: ManagedTicket,
): QueryKey[] {
	return client
		.getQueriesData<ManagedTicket>({ queryKey: ticketKeys.byLinks })
		.filter(([, copy]) => !copy || copy.code === code)
		.map(([queryKey]) => queryKey);
}

/** The keys of everything that shows the ticket. */
function copiesOf(client: QueryClient, ticket: ManagedTicket): QueryKey[] {
	return [
		...copiesByLinks(client, ticket),
		ticketKeys.ofAccounts,
		orderKeys.ofAccounts,
	];
}

/**
 * Loads the ticket again without what's been shown so far: its QR code may be dead, and must not stay on
 * the screen if loading fails.
 */
function dropCopies(client: QueryClient, ticket: ManagedTicket) {
	for (const queryKey of copiesOf(client, ticket)) {
		void client.resetQueries({ queryKey });
	}
}

function refreshCopies(client: QueryClient, ticket: ManagedTicket) {
	for (const queryKey of copiesOf(client, ticket)) {
		void client.invalidateQueries({ queryKey });
	}
}

function renameCopies(client: QueryClient, { ticket, update }: HolderChange) {
	const { firstName, lastName } = update;
	const renamed = <T extends ManagedTicket>(copy: T): T => ({
		...copy,
		holder: { ...copy.holder, firstName, lastName },
	});
	for (const queryKey of copiesByLinks(client, ticket)) {
		client.setQueryData<ManagedTicket>(
			queryKey,
			(copy) => copy && renamed(copy),
		);
	}
	client.setQueriesData<AccountTicket[]>(
		{ queryKey: ticketKeys.ofAccounts },
		(tickets) =>
			tickets?.map((copy) =>
				copy.code === ticket.code ? renamed(copy) : copy,
			),
	);
	refreshCopies(client, ticket);
}

/** The ticket isn't what the page showed any more. */
function isOutdated(error: unknown) {
	return (
		isApiError(error, "INVALID_TOKEN") ||
		isApiError(error, "NOT_FOUND") ||
		isApiError(error, "CONFLICT") ||
		(error instanceof NotSentError && error.reason === "changed")
	);
}

/** Whether a change may have been made although no answer says so. */
export function isChangeUnknown(error: unknown) {
	return !(error instanceof NotSentError) && isOutcomeUnknown(error);
}

const CHANGE = {
	...SENT_ONCE,
	mutationKey: ticketKeys.change,
	// It holds an address, and signing out only clears the queries
	gcTime: 0,
	onSuccess: (
		_data: unknown,
		change: HolderChange,
		_result: unknown,
		{ client }: { client: QueryClient },
	) => {
		if (change.update.email) dropCopies(client, change.ticket);
		else renameCopies(client, change);
	},
	onError: (
		error: Error,
		{ ticket, update }: HolderChange,
		_result: unknown,
		{ client }: { client: QueryClient },
	) => {
		const isUnknown = isChangeUnknown(error);
		if (isOutdated(error) || (isUnknown && update.email)) {
			dropCopies(client, ticket);
		} else if (isUnknown) refreshCopies(client, ticket);
	},
};

/** Another address gives the ticket a new link and a new code: this link is dead then (D89). */
export function changeHolderByLinkMutationOptions(token: string) {
	return mutationOptions({
		...CHANGE,
		mutationFn: async ({ update }: HolderChange) => {
			unwrap(
				await api.PUT("/ticket/manage/holder", {
					body: { ...update, token },
					signal: writeTimeout(),
				}),
			);
		},
	});
}

/**
 * For a ticket the account holds or ordered. Asks for the list first: whoever has the ticket by now would
 * get the name meant for the holder the page still shows.
 */
export function changeHolderInAccountMutationOptions(accountId: string) {
	return mutationOptions({
		...CHANGE,
		mutationFn: async (
			{ ticket, update }: HolderChange<AccountTicket>,
			{ client },
		) => {
			const tickets = await askFirst(
				client,
				ticketKeys.ofAccount(accountId),
				() => listAccountTickets(client, accountId),
			);
			const now = tickets.find(({ id }) => id === ticket.id);
			if (
				now?.code !== ticket.code ||
				now.holder.email !== ticket.holder.email
			) {
				throw new NotSentError("changed");
			}
			unwrap(
				await api.PUT("/ticket/{id}/holder", {
					params: { path: { id: ticket.id } },
					body: update,
					signal: writeTimeout(),
				}),
			);
		},
	});
}
