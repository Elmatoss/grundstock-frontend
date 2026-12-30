import { AuthCard } from "#/features/account/components/AuthCard";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { ManagedTicket } from "../types";
import { QrCode } from "./QrCode";
import { TicketContact } from "./TicketContact";
import { TicketFacts } from "./TicketFacts";

interface TicketViewProps {
	ticket: ManagedTicket;
	/** What can be done with it, and how that went. */
	children: React.ReactNode;
}

/** A page with one ticket, whatever opened it. */
export function TicketView({ ticket, children }: TicketViewProps) {
	if (ticket.status !== "valid") {
		return (
			<AuthCard
				title={m.ticket_cancelled_title()}
				intro={m.ticket_cancelled_text()}
				footer={<TicketContact />}
			>
				<div className="flex flex-col gap-5">
					<TicketFacts ticket={ticket} />
					{children}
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
				{children}
			</div>
		</AuthCard>
	);
}
