import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { TicketContact } from "#/features/ticket/components/TicketContact";
import { m } from "#/paraglide/messages";

interface InvitationPlacedProps {
	onContinue: () => void;
	onStartOver: () => void;
}

/** While the browser is on its way to the order page, and after coming back from there. */
export function InvitationPlaced({
	onContinue,
	onStartOver,
}: InvitationPlacedProps) {
	return (
		<AuthCard title={m.invitation_placed_title()} footer={<TicketContact />}>
			<div className="flex flex-col gap-5">
				<p className="m-0 text-moon-dim">{m.invitation_placed_text()}</p>
				{/* A button, not a link: the token stays out of the page and needs a full page load (D70) */}
				<Button size="lg" onClick={onContinue}>
					{m.invitation_placed_continue()}
				</Button>
				<Button variant="outline" onClick={onStartOver}>
					{m.invitation_placed_back()}
				</Button>
			</div>
		</AuthCard>
	);
}
