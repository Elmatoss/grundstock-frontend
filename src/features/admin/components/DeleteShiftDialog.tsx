import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import {
	deleteShiftMutationOptions,
	type Shift,
	type ShiftType,
} from "../api/shifts";
import { useSendOnce } from "../hooks/useSendOnce";
import { FormDialog } from "./FormDialog";

interface DeleteShiftDialogProps {
	shift: Shift;
	type: ShiftType;
	onClose: () => void;
}

export function DeleteShiftDialog({
	shift,
	type,
	onClose,
}: DeleteShiftDialogProps) {
	const remove = useSendOnce(deleteShiftMutationOptions);
	return (
		<FormDialog
			title={m.admin_shift_delete()}
			intro={m.admin_delete_text({
				name: `${localized(type.name)}, ${formatShiftTime(shift)}`,
			})}
			submitLabel={m.admin_delete()}
			danger
			isPending={remove.isPending}
			error={remove.error}
			onSubmit={() =>
				remove.send(
					{ id: shift.id, editionId: type.editionId },
					{ onSuccess: onClose },
				)
			}
			onClose={onClose}
		/>
	);
}
