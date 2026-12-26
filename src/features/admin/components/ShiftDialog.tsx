import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import {
	type Shift,
	type ShiftType,
	updateShiftMutationOptions,
} from "../api/shifts";
import { useSendOnce } from "../hooks/useSendOnce";
import { refusedField } from "../lib/refusal";
import {
	DATE_RANGE,
	endsNextDay,
	isTimeProblem,
	readShift,
	type TimeProblem,
	typedShift,
} from "../lib/shiftTimes";
import { timeProblemText } from "../lib/timeProblemText";
import { FormDialog } from "./FormDialog";

interface ShiftDialogProps {
	shift: Shift;
	type: ShiftType;
	/** Places taken by now, which the list may know better than `shift`. */
	taken: number;
	onClose: () => void;
}

export function ShiftDialog({ shift, type, taken, onClose }: ShiftDialogProps) {
	const save = useSendOnce(updateShiftMutationOptions);
	const [times, setTimes] = useState(() => typedShift(shift));
	const [capacity, setCapacity] = useState(String(shift.capacity));
	const [problem, setProblem] = useState<TimeProblem | null>(null);

	const onSubmit = () => {
		const before = typedShift(shift);
		const isUnchanged =
			times.date === before.date &&
			times.from === before.from &&
			times.to === before.to;
		const read = isUnchanged ? shift : readShift(times, shift);
		save.reset();
		if (isTimeProblem(read)) {
			setProblem(read);
			return;
		}
		setProblem(null);
		save.send(
			{
				shift,
				editionId: type.editionId,
				body: {
					startsAt: read.startsAt,
					endsAt: read.endsAt,
					capacity: Number(capacity),
				},
			},
			{ onSuccess: onClose },
		);
	};

	const problemAt = (field: TimeProblem["field"]) =>
		problem?.field === field ? timeProblemText(problem) : undefined;

	return (
		<FormDialog
			title={m.admin_shift_edit()}
			intro={`${localized(type.name)}, ${formatShiftTime(shift)}`}
			submitLabel={m.admin_save()}
			isPending={save.isPending}
			error={save.error}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<Field
				label={m.admin_shift_date()}
				type="date"
				{...DATE_RANGE}
				required
				value={times.date}
				error={problemAt("date")}
				onChange={({ target }) => setTimes({ ...times, date: target.value })}
			/>
			<Field
				label={m.admin_shift_from()}
				hint={m.admin_berlin_time()}
				type="time"
				required
				value={times.from}
				error={problemAt("from") ?? refusedField(save.error, "startsAt")}
				onChange={({ target }) => setTimes({ ...times, from: target.value })}
			/>
			<Field
				label={m.admin_shift_to()}
				hint={endsNextDay(times) ? m.admin_next_day() : m.admin_berlin_time()}
				type="time"
				required
				value={times.to}
				error={problemAt("to") ?? refusedField(save.error, "endsAt")}
				onChange={({ target }) => setTimes({ ...times, to: target.value })}
			/>
			<Field
				label={m.admin_capacity()}
				hint={m.admin_capacity_taken({ taken })}
				type="number"
				min={1}
				max={1000}
				step={1}
				required
				value={capacity}
				error={
					isApiError(save.error, "CAPACITY_TOO_LOW")
						? m.admin_capacity_taken({ taken })
						: refusedField(save.error, "capacity")
				}
				onChange={({ target }) => setCapacity(target.value)}
			/>
		</FormDialog>
	);
}
