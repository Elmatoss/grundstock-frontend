import { AuthCard } from "#/features/account/components/AuthCard";
import { m } from "#/paraglide/messages";
import { TicketContact } from "./TicketContact";

export function TicketNotFound() {
	return (
		<AuthCard title={m.invalid_link_title()} footer={<TicketContact />}>
			<p className="m-0 text-moon-dim">{m.ticket_not_found_text()}</p>
		</AuthCard>
	);
}
