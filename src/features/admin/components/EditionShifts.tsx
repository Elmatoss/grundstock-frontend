import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import { ownCopy } from "../api/lists";
import {
	type Shift,
	type ShiftType,
	shiftListQueryOptions,
	shiftTypeListQueryOptions,
} from "../api/shifts";
import { teamListQueryOptions } from "../api/teams";
import { AdminHeading } from "./AdminHeading";
import { DeleteShiftDialog } from "./DeleteShiftDialog";
import { DeleteShiftTypeDialog } from "./DeleteShiftTypeDialog";
import { EditionSelect } from "./EditionSelect";
import { ShiftDialog } from "./ShiftDialog";
import { ShiftTypeCard } from "./ShiftTypeCard";
import { ShiftTypeDialog } from "./ShiftTypeDialog";

interface EditionShiftsProps {
	edition: Edition;
	editions: readonly Edition[];
	onPickYear: (year: number) => void;
}

type OpenDialog =
	| { kind: "type"; type: ShiftType | null }
	| { kind: "deleteType"; type: ShiftType }
	| { kind: "shift" | "deleteShift"; shift: Shift; type: ShiftType };

/** An edition's shift types by Gewerk, each with its shifts. */
export function EditionShifts({
	edition,
	editions,
	onPickYear,
}: EditionShiftsProps) {
	const { data: teams } = useSuspenseQuery(teamListQueryOptions);
	const { data: types } = useSuspenseQuery(
		shiftTypeListQueryOptions(edition.id),
	);
	const { data: shifts } = useSuspenseQuery(shiftListQueryOptions(edition.id));
	const [dialog, setDialog] = useState<OpenDialog | null>(null);
	const close = () => setDialog(null);

	const groups = teams
		.map((team) => ({
			team,
			types: types.filter(({ teamId }) => teamId === team.id),
		}))
		.filter((group) => group.types.length > 0);

	return (
		<main className="flex flex-col gap-10">
			<AdminHeading title={m.admin_tab_shifts()} intro={m.admin_shifts_intro()}>
				<div className="flex flex-wrap items-end gap-3">
					<EditionSelect
						editions={editions}
						value={edition}
						onPick={onPickYear}
					/>
					<Button onClick={() => setDialog({ kind: "type", type: null })}>
						{m.admin_type_new()}
					</Button>
				</div>
			</AdminHeading>

			{groups.length === 0 && (
				<p className="m-0 text-moon-dim">{m.admin_types_empty()}</p>
			)}
			{groups.map(({ team, types: teamTypes }) => (
				<section key={team.id} className="flex flex-col gap-4">
					<h2 className="m-0 font-display text-2xl font-normal text-moon">
						{localized(team.name)}
						{team.archivedAt && (
							<span className="ml-3 font-sans text-sm text-moon-dim">
								{m.admin_archived()}
							</span>
						)}
					</h2>
					{teamTypes.map((type) => (
						<ShiftTypeCard
							key={type.id}
							type={type}
							year={edition.year}
							shifts={shifts.filter(
								({ shiftTypeId }) => shiftTypeId === type.id,
							)}
							onEdit={() => setDialog({ kind: "type", type: ownCopy(type) })}
							onDelete={() => setDialog({ kind: "deleteType", type })}
							onEditShift={(shift) =>
								setDialog({ kind: "shift", shift: ownCopy(shift), type })
							}
							onDeleteShift={(shift) =>
								setDialog({ kind: "deleteShift", shift, type })
							}
						/>
					))}
				</section>
			))}

			{dialog?.kind === "type" && (
				<ShiftTypeDialog
					type={dialog.type}
					editionId={edition.id}
					teams={teams}
					hasShifts={shifts.some(
						({ shiftTypeId }) => shiftTypeId === dialog.type?.id,
					)}
					onClose={close}
				/>
			)}
			{dialog?.kind === "deleteType" && (
				<DeleteShiftTypeDialog type={dialog.type} onClose={close} />
			)}
			{dialog?.kind === "shift" && (
				<ShiftDialog
					shift={dialog.shift}
					type={dialog.type}
					taken={
						shifts.find(({ id }) => id === dialog.shift.id)?.taken ??
						dialog.shift.taken
					}
					onClose={close}
				/>
			)}
			{dialog?.kind === "deleteShift" && (
				<DeleteShiftDialog
					shift={dialog.shift}
					type={dialog.type}
					onClose={close}
				/>
			)}
		</main>
	);
}
