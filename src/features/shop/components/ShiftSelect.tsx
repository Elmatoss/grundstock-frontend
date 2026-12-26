import { useId } from "react";
import { NativeSelect } from "#/components/ui/native-select";
import { cn } from "#/lib/utils";
import { m } from "#/paraglide/messages";
import { formatShiftTime, localized } from "../lib/format";
import { findShift } from "../lib/shifts";
import type { TeamShifts } from "../types";

interface ShiftSelectProps {
	/** Undefined until they're here. */
	teams: TeamShifts[] | undefined;
	/** Empty until one is picked. */
	value: string;
	/** How many of the cart's holders have a place in each shift. */
	picks: ReadonlyMap<string, number>;
	error: string | undefined;
	onPick: (shiftId: string) => void;
}

/** A shift with a place left for one more of the cart's holders. */
export function ShiftSelect({
	teams,
	value,
	picks,
	error,
	onPick,
}: ShiftSelectProps) {
	const id = useId();
	const picked = findShift(teams, value);
	const note =
		error ??
		(teams?.length === 0
			? m.shop_shift_none()
			: picked?.type.description && localized(picked.type.description));

	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={id} className="text-sm font-semibold text-moon">
				{m.shop_shift()}
			</label>
			<NativeSelect
				id={id}
				className="w-full"
				required
				disabled={!teams}
				value={value}
				aria-describedby={note ? `${id}-note` : undefined}
				aria-invalid={error ? true : undefined}
				onChange={({ target }) => onPick(target.value)}
			>
				<option value="">
					{teams ? m.shop_shift_choose() : m.state_loading()}
				</option>
				{teams?.map((team) => (
					<optgroup key={team.id} label={localized(team.name)}>
						{team.shiftTypes.flatMap((type) =>
							type.shifts.map((shift) => {
								const isPicked = shift.id === value;
								const others = (picks.get(shift.id) ?? 0) - (isPicked ? 1 : 0);
								const free = Math.max(0, shift.freePlaces - others);
								return (
									<option
										key={shift.id}
										value={shift.id}
										disabled={free === 0 && !isPicked}
									>
										{m.shop_shift_option({
											type: localized(type.name),
											time: formatShiftTime(shift),
											free:
												free === 0
													? m.shop_shift_full()
													: m.shop_shift_free({ count: free }),
										})}
									</option>
								);
							}),
						)}
					</optgroup>
				))}
			</NativeSelect>
			{note && (
				<p
					id={`${id}-note`}
					className={cn("m-0 text-xs", error ? "text-moon" : "text-moon-dim")}
				>
					{note}
				</p>
			)}
		</div>
	);
}
