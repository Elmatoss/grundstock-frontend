interface SalesSectionProps {
	title: string;
	/** How to read the table below. */
	intro: string;
	children: React.ReactNode;
}

/** A table of the sales page, with what has to be known to read it. */
export function SalesSection({ title, intro, children }: SalesSectionProps) {
	return (
		<section className="flex flex-col gap-4">
			<div>
				<h2 className="m-0 font-display text-2xl font-normal text-moon">
					{title}
				</h2>
				<p className="mt-2 mb-0 max-w-prose text-sm text-moon-dim">{intro}</p>
			</div>
			{children}
		</section>
	);
}
