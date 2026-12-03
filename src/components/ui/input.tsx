import type * as React from "react";

import { cn } from "#/lib/utils.ts";

// shadcn's input, on the site's palette: hairline border, sharp corners like
// the cards, amber focus ring like the buttons.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
	return (
		<input
			type={type}
			data-slot="input"
			className={cn(
				"h-11 w-full min-w-0 rounded-xs border border-input bg-night/60 px-3 text-base text-moon transition-[color,box-shadow,border-color] outline-none placeholder:text-moon-dim/60 selection:bg-glow/35",
				"focus-visible:border-glow focus-visible:ring-[3px] focus-visible:ring-glow/30",
				"disabled:cursor-not-allowed disabled:opacity-50",
				"aria-invalid:border-destructive aria-invalid:ring-destructive/30",
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
