import { useId } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { m } from "#/paraglide/messages";
import type { RowNote, ShiftRow } from "../lib/shiftRows";
import { DATE_RANGE, endsNextDay, type TimeField } from "../lib/shiftTimes";
import { timeProblemText } from "../lib/timeProblemText";

interface ShiftRowFieldsProps {
	row: ShiftRow;
	number: number;
	note: RowNote | undefined;
	/** The field the API refused. */
	refused: TimeField | undefined;
	disabled: boolean;
	onChange: (row: ShiftRow) => void;
	onRemove: () => void;
}

function noteText(note: RowNote | undefined, isRefused: boolean) {
	if (isRefused) return m.admin_field_refused();
	if (!note) return undefined;
	if (note.field) return timeProblemText(note);
	return note.reason === "exists" ? m.admin_row_exists() : m.admin_row_double();
}

/** One of the shifts being entered, on Berlin's clocks. */
export function ShiftRowFields({
	row,
	number,
	note,
	refused,
	disabled,
	onChange,
	onRemove,
}: ShiftRowFieldsProps) {
	const noteId = useId();
	const marked = refused ?? note?.field;
	const text =
		noteText(note, refused !== undefined) ??
		(endsNextDay(row) ? m.admin_next_day() : undefined);

	const field = (key: TimeField, type: "date" | "time", label: string) => (
		<Input
			type={type}
			{...(type === "date" ? DATE_RANGE : {})}
			aria-label={m.admin_row_field({ field: label, number })}
			aria-invalid={marked === key ? true : undefined}
			aria-describedby={text ? noteId : undefined}
			className="w-auto"
			required
			disabled={disabled}
			value={row[key]}
			onChange={({ target }) => onChange({ ...row, [key]: target.value })}
		/>
	);

	return (
		<li className="flex flex-wrap items-center gap-3">
			<span aria-hidden="true" className="w-8 text-sm text-moon-dim">
				{number}
			</span>
			{field("date", "date", m.admin_shift_date())}
			{field("from", "time", m.admin_shift_from())}
			{field("to", "time", m.admin_shift_to())}
			<Button
				type="button"
				variant="secondary"
				size="sm"
				disabled={disabled}
				aria-label={m.admin_row_remove_item({ number })}
				onClick={onRemove}
			>
				{m.admin_row_remove()}
			</Button>
			{text && (
				<p
					id={noteId}
					className={
						note || refused
							? "m-0 text-sm text-moon"
							: "m-0 text-sm text-moon-dim"
					}
				>
					{text}
				</p>
			)}
		</li>
	);
}
