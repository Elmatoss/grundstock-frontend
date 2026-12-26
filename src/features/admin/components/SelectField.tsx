import { useId } from "react";
import { NativeSelect } from "#/components/ui/native-select";
import { cn } from "#/lib/utils";

interface SelectFieldProps extends React.ComponentProps<typeof NativeSelect> {
	label: string;
	hint?: string;
	/** Shown instead of the hint. */
	error?: string;
}

/** A labelled select, like account's Field. */
export function SelectField({
	label,
	hint,
	error,
	...props
}: SelectFieldProps) {
	const id = useId();
	const note = error ?? hint;
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={id} className="text-sm font-semibold text-moon">
				{label}
			</label>
			<NativeSelect
				id={id}
				aria-describedby={note ? `${id}-note` : undefined}
				aria-invalid={error ? true : undefined}
				{...props}
			/>
			{note && (
				<p
					id={`${id}-note`}
					className={cn("m-0 text-xs", error ? "text-moon" : "text-moon-dim")}
				>
					{note}
				</p>
			)}
		</div>
	);
}
