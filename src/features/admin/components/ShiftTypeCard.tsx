import { Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Shift, ShiftType } from "../api/shifts";
import { REQUIREMENT_LABELS } from "../lib/labels";
import { AdminTable } from "./AdminTable";

interface ShiftTypeCardProps {
	type: ShiftType;
	year: number;
	/** Only this type's. */
	shifts: readonly Shift[];
	onEdit: () => void;
	onDelete: () => void;
	onEditShift: (shift: Shift) => void;
	onDeleteShift: (shift: Shift) => void;
}

function sum(numbers: number[]) {
	return numbers.reduce((total, number) => total + number, 0);
}

export function ShiftTypeCard({
	type,
	year,
	shifts,
	onEdit,
	onDelete,
	onEditShift,
	onDeleteShift,
}: ShiftTypeCardProps) {
	const name = localized(type.name);
	return (
		<article
			aria-label={name}
			className="flex flex-col gap-4 rounded-xs border border-border p-4 sm:p-6"
		>
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h3 className="m-0 text-lg font-semibold text-moon">{name}</h3>
					<p className="mt-1 mb-0 text-sm text-moon-dim">
						{REQUIREMENT_LABELS[type.requirement]()}
						{type.description && ` · ${localized(type.description)}`}
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Link
						to="/admin/schichten/neu"
						search={{ year, type: type.id }}
						aria-label={m.admin_add_shifts_to({ name })}
						className="btn btn-primary btn-sm no-underline"
					>
						{m.admin_add_shifts()}
					</Link>
					<Button
						variant="secondary"
						size="sm"
						aria-label={m.admin_edit_item({ name })}
						onClick={onEdit}
					>
						{m.admin_edit()}
					</Button>
					<Button
						variant="destructive"
						size="sm"
						aria-label={m.admin_delete_item({ name })}
						// It would only be refused (SHIFT_TYPE_IN_USE)
						disabled={shifts.length > 0}
						title={shifts.length > 0 ? m.admin_type_has_shifts() : undefined}
						onClick={onDelete}
					>
						{m.admin_delete()}
					</Button>
				</div>
			</div>
			<details open>
				<summary className="cursor-pointer text-sm text-moon-dim">
					{m.admin_shifts_summary({
						shifts: shifts.length,
						taken: sum(shifts.map(({ taken }) => taken)),
						capacity: sum(shifts.map(({ capacity }) => capacity)),
					})}
				</summary>
				<div className="mt-4">
					<AdminTable
						label={m.admin_shifts_of({ name })}
						columns={[
							m.admin_shift_time(),
							m.admin_places(),
							m.admin_col_actions(),
						]}
						empty={m.admin_shifts_empty()}
						isEmpty={shifts.length === 0}
					>
						{shifts.map((shift) => {
							const time = formatShiftTime(shift);
							return (
								<tr key={shift.id}>
									<td className="whitespace-nowrap text-moon">{time}</td>
									<td className="whitespace-nowrap text-moon-dim">
										{m.admin_places_taken({
											taken: shift.taken,
											capacity: shift.capacity,
										})}
									</td>
									<td>
										<div className="flex flex-wrap gap-2">
											<Button
												variant="secondary"
												size="sm"
												aria-label={m.admin_edit_item({
													name: `${name}, ${time}`,
												})}
												onClick={() => onEditShift(shift)}
											>
												{m.admin_edit()}
											</Button>
											<Button
												variant="destructive"
												size="sm"
												aria-label={m.admin_delete_item({
													name: `${name}, ${time}`,
												})}
												onClick={() => onDeleteShift(shift)}
											>
												{m.admin_delete()}
											</Button>
										</div>
									</td>
								</tr>
							);
						})}
					</AdminTable>
				</div>
			</details>
		</article>
	);
}
