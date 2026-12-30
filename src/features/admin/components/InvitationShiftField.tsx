import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Shift, ShiftType } from "../api/shifts";
import type { Team } from "../api/teams";
import { SelectField } from "./SelectField";

interface InvitationShiftFieldProps {
	requirement: ShiftType["requirement"];
	teams: readonly Team[];
	types: readonly ShiftType[];
	shifts: readonly Shift[];
	value: string;
	error: string | undefined;
	onChange: (shiftId: string) => void;
}

/** The shifts that fit a product, by Gewerk and type, with their free places. */
export function InvitationShiftField({
	requirement,
	teams,
	types,
	shifts,
	value,
	error,
	onChange,
}: InvitationShiftFieldProps) {
	const groups = types
		.filter((type) => type.requirement === requirement)
		.map((type) => {
			const team = teams.find(({ id }) => id === type.teamId);
			return {
				id: type.id,
				label: [team, type]
					.flatMap((part) => (part ? localized(part.name) : []))
					.join(": "),
				shifts: shifts.filter(
					({ id, shiftTypeId, startsAt }) =>
						shiftTypeId === type.id &&
						// The one that's picked stays until another is
						(id === value || Date.parse(startsAt) > Date.now()),
				),
			};
		})
		.filter((group) => group.shifts.length > 0);

	return (
		<SelectField
			label={m.admin_product_shift()}
			hint={
				groups.length > 0
					? m.admin_invite_shift_hint()
					: m.admin_invite_shift_none()
			}
			required
			value={value}
			error={error}
			onChange={({ target }) => onChange(target.value)}
		>
			{value === "" && <option value="">{m.admin_invite_choose()}</option>}
			{groups.map((group) => (
				<optgroup key={group.id} label={group.label}>
					{group.shifts.map((shift) => {
						const count = shift.capacity - shift.taken;
						const time = formatShiftTime(shift);
						return (
							<option key={shift.id} value={shift.id} disabled={count <= 0}>
								{count > 0
									? m.admin_invite_shift_option({ time, count })
									: m.admin_invite_shift_full({ time })}
							</option>
						);
					})}
				</optgroup>
			))}
		</SelectField>
	);
}
