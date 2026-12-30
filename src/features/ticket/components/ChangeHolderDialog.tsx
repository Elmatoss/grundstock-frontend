import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { FormDialog } from "#/features/admin/components/FormDialog";
import { correctedEmail } from "#/features/admin/lib/orderMails";
import { refusedField } from "#/features/admin/lib/refusal";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { changeRefusalText } from "../lib/refusalText";
import type { HolderUpdate } from "../types";
import { HolderNameFields } from "./HolderNameFields";

interface ChangeHolderDialogProps {
	/** As it is now; without an address where the page doesn't know it. */
	holder: { firstName: string; lastName: string; email?: string | null };
	/** What another address means for whoever has opened this. */
	warning: string;
	/** The page's own mutation, which outlives the dialog. */
	change: { isPending: boolean; error: Error | null; reset: () => void };
	onSend: (update: HolderUpdate) => void;
	onClose: () => void;
}

/** Says what stops working before anything is sent, and sends an address only if it's another one. */
export function ChangeHolderDialog({
	holder,
	warning,
	change,
	onSend,
	onClose,
}: ChangeHolderDialogProps) {
	const [names, setNames] = useState({
		firstName: holder.firstName,
		lastName: holder.lastName,
	});
	const [typed, setTyped] = useState(holder.email ?? "");
	const email = correctedEmail(typed, { email: holder.email ?? null });
	const { error, isPending } = change;

	// What was refused is no longer what's typed
	const forgetRefusal = () => {
		if (isApiError(error, "VALIDATION_FAILED")) change.reset();
	};

	return (
		<FormDialog
			title={m.ticket_change_title()}
			intro={m.ticket_change_intro()}
			submitLabel={
				email ? m.ticket_change_submit_email() : m.ticket_change_submit()
			}
			danger={email !== undefined}
			isPending={isPending}
			error={error}
			errorText={error && changeRefusalText(error)}
			onSubmit={() =>
				onSend({
					firstName: names.firstName.trim(),
					lastName: names.lastName.trim(),
					...(email && { email }),
				})
			}
			onClose={onClose}
		>
			<HolderNameFields
				names={names}
				error={error}
				disabled={isPending}
				onChange={(changed) => {
					forgetRefusal();
					setNames(changed);
				}}
			/>
			<Field
				label={m.field_email()}
				hint={
					holder.email
						? m.ticket_change_email_hint({ email: holder.email })
						: m.ticket_change_email_unknown_hint()
				}
				type="email"
				maxLength={254}
				autoComplete="off"
				// What the dialog says goes by it, and that has to be what was sent
				disabled={isPending}
				value={typed}
				error={refusedField(error, "email")}
				onChange={({ target }) => {
					forgetRefusal();
					setTyped(target.value);
				}}
			/>
			{email && <Notice>{warning}</Notice>}
		</FormDialog>
	);
}
