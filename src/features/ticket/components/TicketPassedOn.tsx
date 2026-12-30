import { Link } from "@tanstack/react-router";
import { AuthCard } from "#/features/account/components/AuthCard";
import { m } from "#/paraglide/messages";
import { TicketContact } from "./TicketContact";

interface TicketPassedOnProps {
	email: string;
	/** False if the change got no answer, and only the dead link speaks for it. */
	isKnown: boolean;
}

/** After the change that has ended this page's own link (D89). */
export function TicketPassedOn({ email, isKnown }: TicketPassedOnProps) {
	return (
		<AuthCard
			title={
				isKnown ? m.ticket_passed_on_title() : m.ticket_passed_on_likely_title()
			}
			footer={<TicketContact />}
		>
			<div className="flex flex-col gap-5">
				<output className="text-moon">
					{isKnown
						? m.ticket_passed_on_text({ email })
						: m.ticket_passed_on_likely_text({ email })}
				</output>
				<p className="m-0 text-sm text-moon-dim">
					{m.ticket_passed_on_buyer()}{" "}
					<Link to="/konto/tickets">{m.ticket_to_account()}</Link>
				</p>
			</div>
		</AuthCard>
	);
}
