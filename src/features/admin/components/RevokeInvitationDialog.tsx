import { m } from "#/paraglide/messages";
import type { Invitation } from "../api/invitations";
import { revokeInvitationRefusal } from "../lib/invitationRefusal";
import { FormDialog } from "./FormDialog";
import { InvitationSummary } from "./InvitationSummary";
import { OrderBuyer } from "./OrderBuyer";

interface RevokeInvitationDialogProps {
	/** As it is by now. */
	invitation: Invitation;
	/** The page's own mutation, which outlives the dialog. */
	revoke: { isPending: boolean; error: Error | null; reset: () => void };
	onSend: () => void;
	onClose: () => void;
}

export function RevokeInvitationDialog({
	invitation,
	revoke,
	onSend,
	onClose,
}: RevokeInvitationDialogProps) {
	const { invitee, transferDueDate } = invitation;
	return (
		<FormDialog
			title={m.admin_invitation_revoke_title()}
			intro={m.admin_invitation_revoke_intro()}
			submitLabel={m.admin_invitation_revoke()}
			closeLabel={m.order_cancel_keep()}
			danger
			isPending={revoke.isPending}
			error={revoke.error}
			errorText={revoke.error && revokeInvitationRefusal(revoke.error)}
			onSubmit={() => {
				revoke.reset();
				onSend();
			}}
			onClose={onClose}
		>
			<div className="text-sm">
				<OrderBuyer buyer={invitee} />
				<InvitationSummary invitation={invitation} />
			</div>
			<p className="m-0 text-sm text-moon-dim">
				{transferDueDate && invitee.email
					? m.admin_invitation_revoke_mail({ email: invitee.email })
					: m.admin_invitation_revoke_no_mail()}
			</p>
		</FormDialog>
	);
}
