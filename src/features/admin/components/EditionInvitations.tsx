import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { type Edition, editionKeys } from "../api/editions";
import {
	type Invitation,
	invitationListQueryOptions,
	resendInvitationMutationOptions,
	revokeInvitationMutationOptions,
} from "../api/invitations";
import { productListQueryOptions } from "../api/products";
import {
	shiftListQueryOptions,
	shiftTypeListQueryOptions,
} from "../api/shifts";
import { teamListQueryOptions } from "../api/teams";
import { useSendOnce } from "../hooks/useSendOnce";
import { INVITATION_STATE_LABELS } from "../lib/labels";
import { AdminHeading } from "./AdminHeading";
import { AdminTable } from "./AdminTable";
import { EditionSelect } from "./EditionSelect";
import { InvitationRow, type Outcome } from "./InvitationRow";
import { InviteDialog } from "./InviteDialog";
import { ResendInvitationDialog } from "./ResendInvitationDialog";
import { RevokeInvitationDialog } from "./RevokeInvitationDialog";

interface EditionInvitationsProps {
	edition: Edition;
	editions: readonly Edition[];
	/** The invitation that the address points to. */
	marked: string | undefined;
	onPickYear: (year: number) => void;
}

type OpenDialog =
	| { kind: "invite"; seen: readonly string[] }
	| { kind: "resend" | "revoke"; id: string };

const isOver = ({ state }: Invitation) =>
	state === "used" || state === "revoked";

/**
 * An edition's invitations. The dialog about one goes once that's used or revoked, also when the answer was
 * lost or somebody else was faster, so how it went is said in its row.
 */
export function EditionInvitations({
	edition,
	editions,
	marked,
	onPickYear,
}: EditionInvitationsProps) {
	const queryClient = useQueryClient();
	const {
		data: invitations,
		isRefetchError,
		failureCount,
		isPaused,
	} = useSuspenseQuery(invitationListQueryOptions(edition.id));
	const { data: offers } = useSuspenseQuery(
		productListQueryOptions(edition.id),
	);
	const { data: teams } = useSuspenseQuery(teamListQueryOptions);
	const { data: types } = useSuspenseQuery(
		shiftTypeListQueryOptions(edition.id),
	);
	const { data: shifts } = useSuspenseQuery(shiftListQueryOptions(edition.id));
	const resend = useSendOnce(resendInvitationMutationOptions(edition.id));
	const revoke = useSendOnce(revokeInvitationMutationOptions(edition.id));
	const [dialog, setDialog] = useState<OpenDialog | null>(null);
	const [done, setDone] = useState<{ id: string; text: string } | null>(null);

	const products = offers.products.filter(({ hidden }) => hidden);
	const picked =
		dialog && "id" in dialog
			? invitations.find(({ id }) => id === dialog.id)
			: undefined;
	const isPending = resend.isPending || revoke.isPending;
	const isClosed = picked !== undefined && isOver(picked) && !isPending;

	const open = (next: OpenDialog) => {
		resend.reset();
		revoke.reset();
		setDone(null);
		setDialog(next);
		// What the dialog says goes by the invitation, a mail about its order for one. Inviting asks by itself
		if ("id" in next) {
			void queryClient.invalidateQueries({
				queryKey: editionKeys.invitations(edition.id),
			});
		}
	};
	const close = () => setDialog(null);
	const finish = (id: string, text: string) => {
		setDone({ id, text });
		setDialog(null);
	};

	const outcomeOf = ({ id, state }: Invitation): Outcome | null => {
		if (done?.id === id) return { text: done.text, tone: "success" };
		if (picked?.id !== id || !isClosed) return null;
		return {
			text: m.admin_invitation_closed({
				state: INVITATION_STATE_LABELS[state](),
			}),
			tone: "error",
		};
	};

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading
				title={m.admin_tab_invitations()}
				intro={m.admin_invitations_intro()}
			>
				<div className="flex flex-wrap items-end gap-3">
					<EditionSelect
						editions={editions}
						value={edition}
						onPick={onPickYear}
					/>
					{products.length > 0 && (
						<Button
							onClick={() =>
								open({ kind: "invite", seen: invitations.map(({ id }) => id) })
							}
						>
							{m.admin_invite()}
						</Button>
					)}
				</div>
			</AdminHeading>
			{products.length === 0 && (
				<p className="m-0 text-moon-dim">
					{m.admin_invitations_no_product()}{" "}
					<Link to="/admin/produkte" search={{ year: edition.year }}>
						{m.admin_invitations_products_link()}
					</Link>
				</p>
			)}
			{(isRefetchError || failureCount > 0 || isPaused) && (
				<Notice>{m.admin_stale()}</Notice>
			)}

			<AdminTable
				label={m.admin_tab_invitations()}
				columns={[
					m.admin_invitation_name(),
					m.admin_invitation_for(),
					m.admin_col_status(),
					m.admin_invitation_note(),
					m.admin_col_actions(),
				]}
				empty={m.admin_invitations_empty()}
				isEmpty={invitations.length === 0}
			>
				{invitations.map((invitation) => (
					<InvitationRow
						key={invitation.id}
						invitation={invitation}
						isMarked={invitation.id === marked}
						outcome={outcomeOf(invitation)}
						onResend={() => open({ kind: "resend", id: invitation.id })}
						onRevoke={() => open({ kind: "revoke", id: invitation.id })}
					/>
				))}
			</AdminTable>

			{dialog?.kind === "invite" && (
				<InviteDialog
					edition={edition}
					products={products}
					teams={teams}
					types={types}
					shifts={shifts}
					seen={dialog.seen}
					onInvited={({ id, invitee }) =>
						finish(id, m.admin_invite_done({ email: invitee.email ?? "" }))
					}
					onClose={close}
				/>
			)}
			{dialog?.kind === "resend" && picked && !isClosed && (
				<ResendInvitationDialog
					invitation={picked}
					edition={edition}
					resend={resend}
					onSend={(expiresAt) =>
						resend.send(
							{ id: picked.id, expiresAt },
							{
								onSuccess: ({ id, invitee }) =>
									finish(
										id,
										m.admin_invitation_resend_done({
											email: invitee.email ?? "",
										}),
									),
							},
						)
					}
					onClose={close}
				/>
			)}
			{dialog?.kind === "revoke" && picked && !isClosed && (
				<RevokeInvitationDialog
					invitation={picked}
					revoke={revoke}
					onSend={() =>
						revoke.send(
							{ id: picked.id },
							{
								onSuccess: ({ id }) =>
									finish(id, m.admin_invitation_revoke_done()),
							},
						)
					}
					onClose={close}
				/>
			)}
		</main>
	);
}
