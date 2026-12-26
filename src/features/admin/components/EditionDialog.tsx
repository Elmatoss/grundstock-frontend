import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { type Edition, saveEditionMutationOptions } from "../api/editions";
import { useSendOnce } from "../hooks/useSendOnce";
import {
	DATE_TIME_RANGE,
	readDateTimeField,
	toDateTimeField,
} from "../lib/dateTimeField";
import { refusedField } from "../lib/refusal";
import { FormDialog } from "./FormDialog";

interface EditionDialogProps {
	/** Null for a new one, which starts hidden. */
	edition: Edition | null;
	onClose: () => void;
}

type FieldErrors = Partial<Record<"year" | "startsAt" | "endsAt", string>>;

export function EditionDialog({ edition, onClose }: EditionDialogProps) {
	const save = useSendOnce(saveEditionMutationOptions);
	const [year, setYear] = useState(edition ? String(edition.year) : "");
	const [start, setStart] = useState(
		edition ? toDateTimeField(edition.startsAt) : "",
	);
	const [end, setEnd] = useState(
		edition ? toDateTimeField(edition.endsAt) : "",
	);
	const [errors, setErrors] = useState<FieldErrors>({});

	const onSubmit = () => {
		const startsAt = readDateTimeField(start, edition?.startsAt);
		const endsAt = readDateTimeField(end, edition?.endsAt);
		// The API refuses these too, but doesn't say which field it was
		const found: FieldErrors = {};
		if (!startsAt) found.startsAt = m.admin_time_skipped();
		else if (start.slice(0, 4) !== year.trim()) {
			found.startsAt = m.admin_edition_other_year();
		}
		if (!endsAt) found.endsAt = m.admin_time_skipped();
		else if (startsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
			found.endsAt = m.admin_end_before_start();
		}
		setErrors(found);
		save.reset();
		if (!startsAt || !endsAt || Object.keys(found).length > 0) return;
		save.send(
			{
				edition,
				body: { year: Number(year), startsAt, endsAt },
			},
			{ onSuccess: onClose },
		);
	};

	return (
		<FormDialog
			title={edition ? m.admin_edition_edit() : m.admin_edition_new()}
			intro={edition ? undefined : m.admin_edition_new_intro()}
			submitLabel={m.admin_save()}
			isPending={save.isPending}
			error={save.error}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<Field
				label={m.admin_year()}
				hint={m.admin_year_hint()}
				type="number"
				min={2000}
				max={2100}
				required
				value={year}
				error={
					isApiError(save.error, "EDITION_YEAR_TAKEN")
						? errorMessage(save.error)
						: refusedField(save.error, "year")
				}
				onChange={({ target }) => setYear(target.value)}
			/>
			<Field
				label={m.admin_edition_start()}
				hint={m.admin_berlin_time()}
				type="datetime-local"
				{...DATE_TIME_RANGE}
				required
				value={start}
				error={errors.startsAt ?? refusedField(save.error, "startsAt")}
				onChange={({ target }) => setStart(target.value)}
			/>
			<Field
				label={m.admin_edition_end()}
				hint={m.admin_berlin_time()}
				type="datetime-local"
				{...DATE_TIME_RANGE}
				required
				value={end}
				error={errors.endsAt ?? refusedField(save.error, "endsAt")}
				onChange={({ target }) => setEnd(target.value)}
			/>
		</FormDialog>
	);
}
