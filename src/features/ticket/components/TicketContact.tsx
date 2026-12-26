import { site } from "#/lib/site";
import { m } from "#/paraglide/messages";

export function TicketContact() {
	return (
		<p className="m-0">
			{m.ticket_contact()}{" "}
			<a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
		</p>
	);
}
