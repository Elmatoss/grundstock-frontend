import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { m } from "#/paraglide/messages";
import { countPattern, patternRows } from "../lib/shiftRows";
import { DATE_RANGE, type TypedShift } from "../lib/shiftTimes";

interface ShiftPatternFormProps {
	/** Prefilled, as Berlin's dates. */
	firstDay: string;
	lastDay: string;
	/** How many more rows the list takes. */
	room: number;
	disabled: boolean;
	onAdd: (rows: TypedShift[]) => void;
}

/** Fills the list: shifts one after the other, the same on each day. */
export function ShiftPatternForm({
	firstDay,
	lastDay,
	room,
	disabled,
	onAdd,
}: ShiftPatternFormProps) {
	const [typed, setTyped] = useState({
		firstDay,
		lastDay,
		from: "",
		hours: "",
		perDay: "1",
	});
	const pattern = {
		...typed,
		hours: Number(typed.hours),
		perDay: Number(typed.perDay),
	};
	const count = countPattern(pattern);
	const isTooMany = count > room;
	const change =
		(key: keyof typeof typed) =>
		({ target }: React.ChangeEvent<HTMLInputElement>) =>
			setTyped({ ...typed, [key]: target.value });

	return (
		<form
			aria-label={m.admin_pattern_title()}
			className="flex flex-col gap-5 rounded-xs border border-border p-4 sm:p-6"
			onSubmit={(event) => {
				event.preventDefault();
				if (count > 0 && !isTooMany) onAdd(patternRows(pattern));
			}}
		>
			<div>
				<h2 className="m-0 font-display text-2xl font-normal text-moon">
					{m.admin_pattern_title()}
				</h2>
				<p className="mt-2 mb-0 text-sm text-moon-dim">
					{m.admin_pattern_intro()}
				</p>
			</div>
			<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
				<Field
					label={m.admin_pattern_first_day()}
					type="date"
					{...DATE_RANGE}
					required
					disabled={disabled}
					value={typed.firstDay}
					onChange={change("firstDay")}
				/>
				<Field
					label={m.admin_pattern_last_day()}
					type="date"
					{...DATE_RANGE}
					min={typed.firstDay || DATE_RANGE.min}
					required
					disabled={disabled}
					value={typed.lastDay}
					onChange={change("lastDay")}
				/>
				<Field
					label={m.admin_pattern_from()}
					hint={m.admin_berlin_time()}
					type="time"
					required
					disabled={disabled}
					value={typed.from}
					onChange={change("from")}
				/>
				<Field
					label={m.admin_pattern_hours()}
					type="number"
					min={0.25}
					max={24}
					step={0.25}
					required
					disabled={disabled}
					value={typed.hours}
					onChange={change("hours")}
				/>
				<Field
					label={m.admin_pattern_per_day()}
					type="number"
					min={1}
					max={24}
					step={1}
					required
					disabled={disabled}
					value={typed.perDay}
					onChange={change("perDay")}
				/>
			</div>
			<div className="flex flex-wrap items-center gap-4">
				<Button
					type="submit"
					variant="secondary"
					disabled={disabled || isTooMany}
				>
					{m.admin_pattern_add({ count })}
				</Button>
				{isTooMany && (
					<p className="m-0 text-sm text-moon" role="alert">
						{m.admin_pattern_too_many({ count, room })}
					</p>
				)}
			</div>
		</form>
	);
}
