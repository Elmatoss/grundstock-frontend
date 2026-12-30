import { useState } from "react";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import type { Invitation } from "../api/invitations";
import { latestExpiry, readExpiry } from "../lib/invitationExpiry";
import { resendInvitationRefusal } from "../lib/invitationRefusal";
import { formatMoment } from "../lib/moment";
import { refusedField } from "../lib/refusal";
import { ExpiryField } from "./ExpiryField";
import { FormDialog } from "./FormDialog";
import { InvitationSummary } from "./InvitationSummary";
import { OrderBuyer } from "./OrderBuyer";

interface ResendInvitationDialogProps {
	/** As it is by now: it may have expired since the dialog opened. */
	invitation: Invitation;
	edition: Edition;
	/** The page's own mutation, which outlives the dialog. */
	resend: { isPending: boolean; error: Error | null; reset: () => void };
	onSend: (expiresAt: string | undefined) => void;
	onClose: () => void;
}

export function ResendInvitationDialog({
	invitation,
	edition,
	resend,
	onSend,
	onClose,
}: ResendInvitationDialogProps) {
	const [typed, setTyped] = useState("");
	const [isChecked, setIsChecked] = useState(false);
	const isExpired = invitation.state === "expired";
	const latest = latestExpiry(edition, invitation.shift);
	const expiry =
		typed === "" && !isExpired
			? { expiresAt: undefined }
			: readExpiry(typed, latest);
	const problem = isChecked && "problem" in expiry ? expiry.problem : undefined;
	const { error } = resend;

	const onSubmit = () => {
		setIsChecked(true);
		resend.reset();
		if ("problem" in expiry) return;
		onSend(expiry.expiresAt);
	};

	return (
		<FormDialog
			title={m.admin_invitation_resend_title()}
			intro={m.admin_invitation_resend_intro()}
			submitLabel={m.admin_invitation_resend()}
			isPending={resend.isPending}
			error={error}
			errorText={error && resendInvitationRefusal(error)}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<div className="text-sm">
				<OrderBuyer buyer={invitation.invitee} />
				<InvitationSummary invitation={invitation} />
			</div>
			<ExpiryField
				hint={
					isExpired
						? m.admin_invite_expiry_hint({ date: formatMoment(latest) })
						: m.admin_invitation_resend_keep({
								date: m.admin_invitation_until({
									date: formatMoment(invitation.expiresAt),
								}),
								latest: formatMoment(latest),
							})
				}
				latest={latest}
				required={isExpired}
				value={typed}
				problem={problem}
				error={error}
				onChange={(value) => {
					if (refusedField(error, "expiresAt")) resend.reset();
					setTyped(value);
				}}
			/>
			{problem && !error && <Notice>{m.admin_form_marked()}</Notice>}
		</FormDialog>
	);
}
