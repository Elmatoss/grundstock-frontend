import { Field } from "#/features/account/components/Field";
import { refusedField } from "#/features/admin/lib/refusal";
import { m } from "#/paraglide/messages";
import type { HolderNames } from "../types";

interface HolderNameFieldsProps {
	names: HolderNames;
	/** Of the last attempt. */
	error: Error | null;
	disabled: boolean;
	onChange: (names: HolderNames) => void;
}

export function HolderNameFields({
	names,
	error,
	disabled,
	onChange,
}: HolderNameFieldsProps) {
	const limits = {
		autoComplete: "off",
		maxLength: 100,
		// The API wants a non-space character, not only a non-empty value
		pattern: ".*\\S.*",
		required: true,
		disabled,
	};
	return (
		<div className="grid gap-4 sm:grid-cols-2">
			<Field
				label={m.field_first_name()}
				{...limits}
				value={names.firstName}
				error={refusedField(error, "firstName")}
				onChange={({ target }) =>
					onChange({ ...names, firstName: target.value })
				}
			/>
			<Field
				label={m.field_last_name()}
				{...limits}
				value={names.lastName}
				error={refusedField(error, "lastName")}
				onChange={({ target }) =>
					onChange({ ...names, lastName: target.value })
				}
			/>
		</div>
	);
}
