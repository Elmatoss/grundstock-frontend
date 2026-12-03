import { useId } from "react";
import { Input } from "#/components/ui/input";

interface FieldProps extends React.ComponentProps<typeof Input> {
	label: string;
	hint?: string;
}

/** A labelled input. Constraints (required, type, minLength) are the browser's own validation. */
export function Field({ label, hint, id, ...props }: FieldProps) {
	const fallbackId = useId();
	const inputId = id ?? fallbackId;
	const hintId = `${inputId}-hint`;
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={inputId} className="text-sm font-semibold text-moon">
				{label}
			</label>
			<Input
				id={inputId}
				aria-describedby={hint ? hintId : undefined}
				{...props}
			/>
			{hint && (
				<p id={hintId} className="m-0 text-xs text-moon-dim">
					{hint}
				</p>
			)}
		</div>
	);
}

/** Password fields share the API's limits: 10 to 256 characters, nothing else. */
export const NEW_PASSWORD = {
	type: "password",
	minLength: 10,
	maxLength: 256,
	autoComplete: "new-password",
	required: true,
} as const;
