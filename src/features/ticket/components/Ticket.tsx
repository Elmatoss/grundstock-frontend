import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Notice } from "#/features/account/components/Notice";
import { localized } from "#/features/shop/lib/format";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import {
	isDeadLink,
	managedTicketQueryOptions,
	ticketKeys,
} from "../api/ticket";
import { QrCode } from "./QrCode";
import { TicketContact } from "./TicketContact";
import { TicketFacts } from "./TicketFacts";
import { TicketNotFound } from "./TicketNotFound";

interface TicketProps {
	token: string;
}

export function Ticket({ token }: TicketProps) {
	const queryClient = useQueryClient();
	const {
		data: ticket,
		error,
		failureReason,
		isFetching,
		isPaused,
		refetch,
	} = useQuery(managedTicketQueryOptions(token));

	// Before the ticket: a link that was replaced or is over takes the one shown so far with it
	if (isDeadLink(error)) return <TicketNotFound />;

	if (!ticket) {
		// Said after the first failure: trying again by itself can take a minute
		const problem = error ?? failureReason;
		// refetch() would only wait for the request under way, which may hang
		const startOver = () =>
			queryClient.resetQueries({ queryKey: ticketKeys.managed(token) });
		return (
			<AuthCard title={m.ticket_page_title()} footer={<TicketContact />}>
				{problem || isPaused ? (
					<div className="flex flex-col gap-5">
						<Notice>
							{problem ? errorMessage(problem) : m.error_network()}
						</Notice>
						<Button variant="outline" onClick={() => void startOver()}>
							{m.ticket_retry()}
						</Button>
					</div>
				) : (
					<p className="m-0 text-moon-dim">{m.state_loading()}</p>
				)}
			</AuthCard>
		);
	}

	const staleNotice = error && (
		<div className="flex flex-col items-start gap-3">
			<output className="text-sm text-moon-dim">
				{m.ticket_error_stale()} {errorMessage(error)}
			</output>
			<Button
				variant="outline"
				size="sm"
				disabled={isFetching}
				onClick={() => void refetch()}
			>
				{m.ticket_retry()}
			</Button>
		</div>
	);

	if (ticket.status !== "valid") {
		return (
			<AuthCard
				title={m.ticket_cancelled_title()}
				intro={m.ticket_cancelled_text()}
				footer={<TicketContact />}
			>
				<div className="flex flex-col gap-5">
					<TicketFacts ticket={ticket} />
					{staleNotice}
				</div>
			</AuthCard>
		);
	}

	return (
		<AuthCard
			title={localized(ticket.product.name)}
			intro={
				ticket.product.kind === "shuttle"
					? m.ticket_show_shuttle()
					: m.ticket_show()
			}
			footer={<TicketContact />}
		>
			<div className="flex flex-col gap-5">
				<div className="flex justify-center">
					<QrCode
						value={ticket.code}
						label={m.ticket_qr_label({ code: ticket.code })}
					/>
				</div>
				<p className="m-0 text-sm text-moon-dim">{m.ticket_screenshot()}</p>
				<TicketFacts ticket={ticket} />
				{staleNotice}
			</div>
		</AuthCard>
	);
}
