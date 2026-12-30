import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { formatDay } from "#/features/order/lib/format";
import { cn } from "#/lib/utils";
import { m } from "#/paraglide/messages";
import type { Invitation } from "../api/invitations";
import { INVITATION_STATE_LABELS } from "../lib/labels";
import { formatMoment } from "../lib/moment";
import { InvitationSummary } from "./InvitationSummary";
import { OrderBuyer } from "./OrderBuyer";

/** How the last change to an invitation went. */
export interface Outcome {
	text: string;
	tone: "success" | "error";
}

interface InvitationRowProps {
	invitation: Invitation;
	/** The address points to it. */
	isMarked: boolean;
	outcome: Outcome | null;
	onResend: () => void;
	onRevoke: () => void;
}

export function InvitationRow({
	invitation,
	isMarked,
	outcome,
	onResend,
	onRevoke,
}: InvitationRowProps) {
	const { id, invitee, shift, state, transferDueDate } = invitation;
	const name = `${invitee.firstName} ${invitee.lastName}`;
	const expiry = { date: formatMoment(invitation.expiresAt) };
	const isLive = state === "open" || state === "expired";
	return (
		<tr
			id={id}
			aria-current={isMarked ? "true" : undefined}
			className={cn("align-top", isMarked && "bg-glow/10")}
		>
			<td>
				<OrderBuyer buyer={invitee} />
			</td>
			<td>
				<InvitationSummary invitation={invitation} />
			</td>
			<td className="text-moon-dim">
				<div className="text-moon">{INVITATION_STATE_LABELS[state]()}</div>
				{state === "open" && <div>{m.admin_invitation_until(expiry)}</div>}
				{state === "expired" && <div>{m.admin_invitation_since(expiry)}</div>}
				{transferDueDate && (
					<div>
						{m.admin_order_transfer_by({ date: formatDay(transferDueDate) })}
					</div>
				)}
				{transferDueDate && shift && state === "expired" && (
					<div>{m.admin_invitation_holds_place()}</div>
				)}
				<div>
					{m.admin_invitation_created({
						date: formatMoment(invitation.createdAt),
					})}
				</div>
			</td>
			<td className="max-w-60 whitespace-pre-line break-words text-moon-dim">
				{invitation.note}
			</td>
			<td>
				<div className="flex flex-col items-start gap-2">
					{outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}
					{isLive && (
						<div className="flex flex-wrap gap-2">
							{invitee.email && (
								<Button
									variant="secondary"
									size="sm"
									aria-label={m.admin_invitation_resend_item({ name })}
									onClick={onResend}
								>
									{m.admin_invitation_resend()}
								</Button>
							)}
							<Button
								variant="destructive"
								size="sm"
								aria-label={m.admin_invitation_revoke_item({ name })}
								onClick={onRevoke}
							>
								{m.admin_invitation_revoke()}
							</Button>
						</div>
					)}
				</div>
			</td>
		</tr>
	);
}
