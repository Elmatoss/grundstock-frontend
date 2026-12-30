import { Field } from "#/features/account/components/Field";
import { m } from "#/paraglide/messages";
import { DATE_TIME_RANGE } from "../lib/dateTimeField";
import type { ExpiryProblem } from "../lib/invitationExpiry";
import { formatMoment } from "../lib/moment";
import { refusedField } from "../lib/refusal";

interface ExpiryFieldProps {
	hint: string;
	/** The last moment that's allowed. */
	latest: string;
	required?: boolean;
	disabled?: boolean;
	value: string;
	problem: ExpiryProblem | undefined;
	error: Error | null;
	onChange: (value: string) => void;
}

/** Until when an invitation is valid. */
export function ExpiryField({
	latest,
	problem,
	error,
	onChange,
	...props
}: ExpiryFieldProps) {
	// The API doesn't say why, and it can only be one of the two
	const isRefused =
		problem === "too_late" || refusedField(error, "expiresAt") !== undefined;
	return (
		<Field
			label={m.admin_invite_expiry()}
			type="datetime-local"
			{...DATE_TIME_RANGE}
			{...props}
			error={
				problem === "skipped"
					? m.admin_time_skipped()
					: isRefused
						? m.admin_invite_expiry_refused({ date: formatMoment(latest) })
						: undefined
			}
			onChange={({ target }) => onChange(target.value)}
		/>
	);
}
