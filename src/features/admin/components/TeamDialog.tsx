import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { saveTeamMutationOptions, type Team } from "../api/teams";
import { useSendOnce } from "../hooks/useSendOnce";
import { refusedField } from "../lib/refusal";
import { SLUG_PATTERN, slugOf } from "../lib/slug";
import { readTexts, textsOf } from "../lib/texts";
import { FormDialog } from "./FormDialog";
import { LocalizedFields } from "./LocalizedFields";

interface TeamDialogProps {
	/** Null for a new one. */
	team: Team | null;
	onClose: () => void;
}

export function TeamDialog({ team, onClose }: TeamDialogProps) {
	const save = useSendOnce(saveTeamMutationOptions);
	const [texts, setTexts] = useState(() => textsOf(team));
	// Null follows the name, until it's typed over
	const [typedSlug, setTypedSlug] = useState(team?.slug ?? null);
	const [archived, setArchived] = useState(Boolean(team?.archivedAt));
	const slug = typedSlug ?? slugOf(texts.nameDe);

	const onSubmit = () =>
		save.send(
			{ team, body: { slug, archived, ...readTexts(texts) } },
			{ onSuccess: onClose },
		);

	return (
		<FormDialog
			title={team ? m.admin_team_edit() : m.admin_team_new()}
			submitLabel={m.admin_save()}
			isPending={save.isPending}
			error={save.error}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<LocalizedFields value={texts} error={save.error} onChange={setTexts} />
			<Field
				label={m.admin_slug()}
				hint={m.admin_slug_hint()}
				maxLength={50}
				pattern={SLUG_PATTERN}
				title={m.admin_slug_hint()}
				required
				value={slug}
				error={
					isApiError(save.error, "TEAM_SLUG_TAKEN")
						? errorMessage(save.error)
						: refusedField(save.error, "slug")
				}
				onChange={({ target }) => setTypedSlug(target.value)}
			/>
			{team && (
				<label className="flex items-start gap-3 text-sm text-moon">
					<input
						type="checkbox"
						className="mt-0.5 size-4 accent-glow"
						checked={archived}
						onChange={({ target }) => setArchived(target.checked)}
					/>
					{m.admin_team_archive()}
				</label>
			)}
		</FormDialog>
	);
}
