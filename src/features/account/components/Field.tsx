import { useId } from "react";
import { Input } from "#/components/ui/input";
import { cn } from "#/lib/utils";

interface FieldProps extends React.ComponentProps<typeof Input> {
	label: string;
	hint?: string;
	/** What the API refused; shown instead of the hint. */
	error?: string;
}

/** A labelled input. Constraints (required, type, minLength) are the browser's own validation. */
export function Field({ label, hint, error, id, ...props }: FieldProps) {
	const fallbackId = useId();
	const inputId = id ?? fallbackId;
	const hintId = `${inputId}-hint`;
	const note = error ?? hint;
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={inputId} className="text-sm font-semibold text-moon">
				{label}
			</label>
			<Input
				id={inputId}
				aria-describedby={note ? hintId : undefined}
				aria-invalid={error ? true : undefined}
				{...props}
			/>
			{note && (
				<p
					id={hintId}
					className={cn("m-0 text-xs", error ? "text-moon" : "text-moon-dim")}
				>
					{note}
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
