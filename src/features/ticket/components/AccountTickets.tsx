import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { QueryPending } from "#/components/QueryPending";
import { QueryStale } from "#/components/QueryStale";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { accountTicketsQueryOptions } from "../api/accountTickets";
import { changeHolderInAccountMutationOptions } from "../api/changeHolder";
import { useHolderChange } from "../hooks/useHolderChange";
import { accountOutcomeText } from "../lib/outcomeText";
import type { AccountTicket } from "../types";
import { AccountTicketCard } from "./AccountTicketCard";
import { ChangeHolderDialog } from "./ChangeHolderDialog";

interface AccountTicketsProps {
	accountId: string;
}

export function AccountTickets({ accountId }: AccountTicketsProps) {
	const options = accountTicketsQueryOptions(accountId);
	const query = useQuery(options);
	const { data: tickets } = query;
	const { change, changing, outcome, open, close, send } = useHolderChange(
		changeHolderInAccountMutationOptions(accountId),
	);
	const outcomeText = outcome && accountOutcomeText(outcome, tickets ?? null);
	// One at a time: a scanner held between two could read the wrong one
	const [shownId, setShownId] = useState<string | null>(null);

	const card = (ticket: AccountTicket) => (
		<AccountTicketCard
			key={ticket.id}
			ticket={ticket}
			isCodeNew={
				ticket.status === "valid" &&
				ticket.id === outcome?.ticket.id &&
				ticket.code !== outcome.ticket.code
			}
			isCodeShown={ticket.id === shownId}
			onToggleCode={() => setShownId(ticket.id === shownId ? null : ticket.id)}
			onChange={() => open(ticket)}
		/>
	);
	const own = tickets?.filter((ticket) => ticket.own) ?? [];
	const forOthers = tickets?.filter((ticket) => !ticket.own) ?? [];

	return (
		<>
			{outcomeText && (
				<Notice tone={outcome.isKnown ? "success" : "error"}>
					{outcomeText}
				</Notice>
			)}
			{!tickets && <QueryPending query={query} queryKey={options.queryKey} />}
			{tickets?.length === 0 && (
				<p className="m-0 text-moon-dim">{m.account_tickets_empty()}</p>
			)}
			{own.length > 0 && (
				<section className="flex flex-col gap-4">
					<h2 className="m-0 font-display text-2xl font-normal text-moon">
						{m.account_tickets_own()}
					</h2>
					{own.map(card)}
				</section>
			)}
			{forOthers.length > 0 && (
				<section className="flex flex-col gap-4">
					<h2 className="m-0 font-display text-2xl font-normal text-moon">
						{m.account_tickets_others()}
					</h2>
					{forOthers.map(card)}
				</section>
			)}
			{tickets && <QueryStale query={query} />}
			{changing && (
				<ChangeHolderDialog
					holder={changing.holder}
					warning={
						changing.own
							? m.ticket_change_warning()
							: m.ticket_change_warning_buyer()
					}
					change={change}
					onSend={send}
					onClose={close}
				/>
			)}
		</>
	);
}
