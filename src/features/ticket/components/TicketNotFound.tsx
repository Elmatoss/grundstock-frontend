import { AuthCard } from "#/features/account/components/AuthCard";
import { m } from "#/paraglide/messages";
import { OtherWays } from "./OtherWays";
import { TicketContact } from "./TicketContact";

/** Names every reason: the API doesn't say which one it is. */
export function TicketNotFound() {
	return (
		<AuthCard title={m.invalid_link_title()} footer={<TicketContact />}>
			<div className="flex flex-col gap-5">
				<p className="m-0 text-moon-dim">{m.ticket_not_found_text()}</p>
				<OtherWays />
			</div>
		</AuthCard>
	);
}
