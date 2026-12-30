import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";

/** To a ticket whose link doesn't work. */
export function OtherWays() {
	return (
		<div className="flex flex-col items-start gap-2 text-sm">
			<Link to="/konto/tickets">{m.ticket_to_account()}</Link>
			<Link to="/ticket/code">{m.ticket_to_code()}</Link>
		</div>
	);
}
