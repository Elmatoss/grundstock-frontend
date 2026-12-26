import type * as React from "react";

import { cn } from "#/lib/utils.ts";

// A plain <select> styled like Input: keyboard, screen readers and mobile
// pickers work without a custom listbox.
function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
	return (
		<select
			data-slot="native-select"
			className={cn(
				"h-11 min-w-0 rounded-xs border border-input bg-night px-3 text-sm text-moon transition-[color,box-shadow,border-color] outline-none",
				"focus-visible:border-glow focus-visible:ring-[3px] focus-visible:ring-glow/30",
				"disabled:cursor-not-allowed disabled:opacity-50",
				"aria-invalid:border-destructive aria-invalid:ring-destructive/30",
				className,
			)}
			{...props}
		/>
	);
}

export { NativeSelect };
