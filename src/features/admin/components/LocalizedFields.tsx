import { useId } from "react";
import { Textarea } from "#/components/ui/textarea";
import { Field } from "#/features/account/components/Field";
import { m } from "#/paraglide/messages";
import { refusedField } from "../lib/refusal";
import type { TextsInput } from "../lib/texts";

interface LocalizedFieldsProps {
	value: TextsInput;
	error: Error | null;
	onChange: (value: TextsInput) => void;
}

const MAX_LENGTH = 2000;

/** Name and description in both languages; the description is there in both or in neither. */
export function LocalizedFields({
	value,
	error,
	onChange,
}: LocalizedFieldsProps) {
	const id = useId();
	const hasDescription =
		value.descriptionDe.trim() !== "" || value.descriptionEn.trim() !== "";

	const description = (
		key: "descriptionDe" | "descriptionEn",
		path: string,
		label: string,
	) => {
		const refused = refusedField(error, path);
		return (
			<div className="flex flex-col gap-1.5">
				<label
					htmlFor={`${id}-${key}`}
					className="text-sm font-semibold text-moon"
				>
					{label}
				</label>
				<Textarea
					id={`${id}-${key}`}
					maxLength={MAX_LENGTH}
					required={hasDescription}
					value={value[key]}
					aria-invalid={refused ? true : undefined}
					aria-describedby={`${id}-${key}-note`}
					onChange={({ target }) => onChange({ ...value, [key]: target.value })}
				/>
				<p id={`${id}-${key}-note`} className="m-0 text-xs text-moon-dim">
					{refused ?? m.admin_description_hint()}
				</p>
			</div>
		);
	};

	return (
		<>
			<Field
				label={m.admin_name_de()}
				maxLength={MAX_LENGTH}
				required
				value={value.nameDe}
				error={refusedField(error, "name.de")}
				onChange={({ target }) => onChange({ ...value, nameDe: target.value })}
			/>
			<Field
				label={m.admin_name_en()}
				maxLength={MAX_LENGTH}
				required
				value={value.nameEn}
				error={refusedField(error, "name.en")}
				onChange={({ target }) => onChange({ ...value, nameEn: target.value })}
			/>
			{description("descriptionDe", "description.de", m.admin_description_de())}
			{description("descriptionEn", "description.en", m.admin_description_en())}
		</>
	);
}
