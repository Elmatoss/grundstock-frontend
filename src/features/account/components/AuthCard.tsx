interface AuthCardProps {
	title: string;
	intro?: React.ReactNode;
	children: React.ReactNode;
	footer?: React.ReactNode;
}

/** The card every signed-out account page sits in; the _auth layout centers it. */
export function AuthCard({ title, intro, children, footer }: AuthCardProps) {
	return (
		<>
			<h1 className="mb-3 font-display text-4xl text-moon">{title}</h1>
			{intro && <p className="mt-0 mb-8 text-moon-dim">{intro}</p>}
			<div className="inner-edge rounded-xs border border-border bg-night-soft/50 p-6 sm:p-8">
				{children}
			</div>
			{footer && (
				<div className="mt-6 flex flex-col gap-2 text-sm text-moon-dim">
					{footer}
				</div>
			)}
		</>
	);
}
