import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { deleteShiftTypeMutationOptions, type ShiftType } from "../api/shifts";
import { useSendOnce } from "../hooks/useSendOnce";
import { FormDialog } from "./FormDialog";

interface DeleteShiftTypeDialogProps {
	type: ShiftType;
	onClose: () => void;
}

export function DeleteShiftTypeDialog({
	type,
	onClose,
}: DeleteShiftTypeDialogProps) {
	const remove = useSendOnce(deleteShiftTypeMutationOptions);
	return (
		<FormDialog
			title={m.admin_type_delete()}
			intro={m.admin_delete_text({ name: localized(type.name) })}
			submitLabel={m.admin_delete()}
			danger
			isPending={remove.isPending}
			error={remove.error}
			onSubmit={() =>
				remove.send(
					{ id: type.id, editionId: type.editionId },
					{ onSuccess: onClose },
				)
			}
			onClose={onClose}
		/>
	);
}
