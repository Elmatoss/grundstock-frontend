import { useState } from "react";
import { localized } from "#/features/shop/lib/format";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { type ShiftType, saveShiftTypeMutationOptions } from "../api/shifts";
import type { Team } from "../api/teams";
import { useSendOnce } from "../hooks/useSendOnce";
import { REQUIREMENT_LABELS, REQUIREMENTS } from "../lib/labels";
import { refusedField } from "../lib/refusal";
import { readTexts, textsOf } from "../lib/texts";
import { FormDialog } from "./FormDialog";
import { LocalizedFields } from "./LocalizedFields";
import { SelectField } from "./SelectField";

interface ShiftTypeDialogProps {
	/** Null for a new one. */
	type: ShiftType | null;
	editionId: string;
	teams: readonly Team[];
	/** Its requirement is fixed then. */
	hasShifts: boolean;
	onClose: () => void;
}

export function ShiftTypeDialog({
	type,
	editionId,
	teams,
	hasShifts,
	onClose,
}: ShiftTypeDialogProps) {
	const save = useSendOnce(saveShiftTypeMutationOptions);
	const [texts, setTexts] = useState(() => textsOf(type));
	const [teamId, setTeamId] = useState(type?.teamId ?? "");
	const [requirement, setRequirement] = useState(
		type?.requirement ?? "standard",
	);

	// It may stay in an archived Gewerk, but none moves to one. One that was archived while it was picked
	// is still listed, so that the select doesn't show another.
	const isOpen = (team: Team) =>
		team.archivedAt === null || team.id === type?.teamId;
	const picked = teams.find(({ id }) => id === teamId);
	const isTeamClosed = picked !== undefined && !isOpen(picked);

	const onSubmit = () => {
		if (isTeamClosed) return;
		save.send(
			{
				type,
				editionId,
				body: { teamId, requirement, ...readTexts(texts) },
			},
			{ onSuccess: onClose },
		);
	};

	return (
		<FormDialog
			title={type ? m.admin_type_edit() : m.admin_type_new()}
			submitLabel={m.admin_save()}
			isPending={save.isPending}
			error={save.error}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<SelectField
				label={m.admin_team()}
				required
				value={teamId}
				error={
					isTeamClosed
						? m.admin_team_closed()
						: refusedField(save.error, "teamId")
				}
				onChange={({ target }) => setTeamId(target.value)}
			>
				<option value="">{m.admin_team_choose()}</option>
				{teams
					.filter((team) => isOpen(team) || team.id === teamId)
					.map((team) => (
						<option key={team.id} value={team.id}>
							{team.archivedAt
								? m.admin_team_archived_option({ name: localized(team.name) })
								: localized(team.name)}
						</option>
					))}
			</SelectField>
			<LocalizedFields value={texts} error={save.error} onChange={setTexts} />
			<SelectField
				label={m.admin_requirement()}
				hint={
					hasShifts ? m.admin_requirement_fixed() : m.admin_requirement_hint()
				}
				disabled={hasShifts && requirement === type?.requirement}
				value={requirement}
				error={
					isApiError(save.error, "SHIFT_TYPE_IN_USE")
						? errorMessage(save.error)
						: refusedField(save.error, "requirement")
				}
				onChange={({ target }) => {
					const next = REQUIREMENTS.find((value) => value === target.value);
					if (next) setRequirement(next);
				}}
			>
				{REQUIREMENTS.map((value) => (
					<option key={value} value={value}>
						{REQUIREMENT_LABELS[value]()}
					</option>
				))}
			</SelectField>
		</FormDialog>
	);
}
