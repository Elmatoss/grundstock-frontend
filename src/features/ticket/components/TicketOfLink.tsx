import { useQuery } from "@tanstack/react-query";
import { QueryPending } from "#/components/QueryPending";
import { QueryStale } from "#/components/QueryStale";
import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import {
	isDeadLink,
	managedTicketQueryOptions,
	ticketKeys,
} from "../api/ticket";
import { linkOutcomeText } from "../lib/outcomeText";
import type { ChangeOutcome, ManagedTicket } from "../types";
import { TicketContact } from "./TicketContact";
import { TicketNotFound } from "./TicketNotFound";
import { TicketPassedOn } from "./TicketPassedOn";
import { TicketView } from "./TicketView";

interface TicketOfLinkProps {
	token: string;
	/** Of the last change made here. */
	outcome: ChangeOutcome | null;
	onChange: (ticket: ManagedTicket) => void;
}

export function TicketOfLink({ token, outcome, onChange }: TicketOfLinkProps) {
	const query = useQuery(managedTicketQueryOptions(token));
	const { data: ticket, error } = query;

	// Before the ticket: a link that was replaced or is over takes the one shown so far with it
	if (isDeadLink(error)) {
		const email = outcome?.update.email;
		// Seen since the change, the ticket says that it wasn't the change that ended the link
		return email && !ticket ? (
			<TicketPassedOn email={email} isKnown={outcome.isKnown} />
		) : (
			<TicketNotFound />
		);
	}

	const outcomeText = outcome && linkOutcomeText(outcome, ticket ?? null);
	const outcomeNotice = outcomeText && (
		<Notice tone={outcome.isKnown ? "success" : "error"}>{outcomeText}</Notice>
	);

	if (!ticket) {
		return (
			<AuthCard title={m.ticket_page_title()} footer={<TicketContact />}>
				<div className="flex flex-col gap-5">
					{outcomeNotice}
					<QueryPending query={query} queryKey={ticketKeys.managed(token)} />
				</div>
			</AuthCard>
		);
	}

	return (
		<TicketView ticket={ticket}>
			{outcomeNotice}
			{ticket.status === "valid" && (
				<Button variant="outline" onClick={() => onChange(ticket)}>
					{m.ticket_change()}
				</Button>
			)}
			<QueryStale query={query} />
		</TicketView>
	);
}
