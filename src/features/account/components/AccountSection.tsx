import { cn } from "#/lib/utils";

interface AccountSectionProps {
	title: string;
	intro?: string;
	danger?: boolean;
	children: React.ReactNode;
}

/** One card on /konto. */
export function AccountSection({
	title,
	intro,
	danger,
	children,
}: AccountSectionProps) {
	return (
		<section
			className={cn(
				"inner-edge rounded-xs border bg-night-soft/50 p-6 sm:p-8",
				danger ? "border-destructive/40" : "border-border",
			)}
		>
			<h2 className="mt-0 mb-2 font-display text-2xl font-normal text-moon">
				{title}
			</h2>
			{intro && <p className="mt-0 mb-5 text-sm text-moon-dim">{intro}</p>}
			{children}
		</section>
	);
}
