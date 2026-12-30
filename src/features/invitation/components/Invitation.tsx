import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Notice } from "#/features/account/components/Notice";
import { formatDateTime } from "#/features/shop/lib/format";
import { TicketContact } from "#/features/ticket/components/TicketContact";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { useInvitation } from "../hooks/useInvitation";
import { transferText } from "../lib/transferText";
import { InvitationCheckout } from "./InvitationCheckout";
import { InvitationNotFound } from "./InvitationNotFound";
import { InvitationPlaced } from "./InvitationPlaced";

interface InvitationProps {
	token: string;
}

export function Invitation({ token }: InvitationProps) {
	const state = useInvitation(token);
	const { invitation, placed, loadError, isLoading, reload } = state;

	if (placed) {
		return (
			<InvitationPlaced
				onContinue={() => state.goToOrder(placed)}
				onStartOver={state.startOver}
			/>
		);
	}
	// Before the invitation: a link that is over by now takes the one shown so far with it
	if (state.isDead) return <InvitationNotFound />;

	const reloadButton = (
		<Button variant="outline" disabled={isLoading} onClick={reload}>
			{m.invitation_check_again()}
		</Button>
	);

	if (!invitation) {
		return (
			<AuthCard title={m.invitation_page_title()} footer={<TicketContact />}>
				{loadError && !isLoading ? (
					<div className="flex flex-col gap-5">
						<Notice>{errorMessage(loadError)}</Notice>
						{reloadButton}
					</div>
				) : (
					<p className="m-0 text-moon-dim">{m.state_loading()}</p>
				)}
			</AuthCard>
		);
	}

	const { firstName, product, expiresAt, transferDueDate } = invitation;
	const title = m.invitation_title({ name: firstName });

	if (product.priceCents === null) {
		return (
			<AuthCard title={title} footer={<TicketContact />}>
				<div className="flex flex-col gap-5">
					<p className="m-0 text-moon-dim">
						{transferDueDate
							? transferText(transferDueDate, state.loadedAt)
							: m.invitation_nothing_to_order()}
					</p>
					{loadError && <Notice>{errorMessage(loadError)}</Notice>}
					{reloadButton}
				</div>
			</AuthCard>
		);
	}

	return (
		<AuthCard
			title={title}
			intro={m.invitation_intro({ date: formatDateTime(expiresAt) })}
			footer={<TicketContact />}
		>
			<InvitationCheckout
				invitation={invitation}
				priceCents={product.priceCents}
				state={state}
			/>
		</AuthCard>
	);
}
