import { useState } from "react";
import { FormDialog } from "#/features/admin/components/FormDialog";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { changeRefusalText } from "../lib/refusalText";
import type { HolderNames } from "../types";
import { HolderNameFields } from "./HolderNameFields";

interface RenameHolderDialogProps {
	holder: HolderNames;
	/** The page's own mutation, which outlives the dialog. */
	rename: { isPending: boolean; error: Error | null; reset: () => void };
	onSend: (names: HolderNames) => void;
	onClose: () => void;
}

/** For whoever came with code and address, which don't prove enough for more than the name (D90). */
export function RenameHolderDialog({
	holder,
	rename,
	onSend,
	onClose,
}: RenameHolderDialogProps) {
	const [names, setNames] = useState(holder);
	const { error, isPending } = rename;

	return (
		<FormDialog
			title={m.ticket_rename()}
			intro={m.ticket_rename_intro()}
			submitLabel={m.ticket_change_submit()}
			isPending={isPending}
			error={error}
			errorText={error && changeRefusalText(error)}
			onSubmit={() =>
				onSend({
					firstName: names.firstName.trim(),
					lastName: names.lastName.trim(),
				})
			}
			onClose={onClose}
		>
			<HolderNameFields
				names={names}
				error={error}
				disabled={isPending}
				onChange={(changed) => {
					if (isApiError(error, "VALIDATION_FAILED")) rename.reset();
					setNames(changed);
				}}
			/>
		</FormDialog>
	);
}
