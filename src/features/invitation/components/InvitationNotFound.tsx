import { AuthCard } from "#/features/account/components/AuthCard";
import { TicketContact } from "#/features/ticket/components/TicketContact";
import { m } from "#/paraglide/messages";

/** One text whatever became of the link, which is all the API says. */
export function InvitationNotFound() {
	return (
		<AuthCard title={m.invalid_link_title()} footer={<TicketContact />}>
			<p className="m-0 text-moon-dim">{m.invitation_not_found_text()}</p>
		</AuthCard>
	);
}
