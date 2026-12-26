interface AdminHeadingProps {
	title: string;
	intro: string;
	/** What the page can do as a whole, next to its title. */
	children?: React.ReactNode;
}

export function AdminHeading({ title, intro, children }: AdminHeadingProps) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-4">
			<div>
				<h1 className="m-0 font-display text-4xl text-moon">{title}</h1>
				<p className="mt-2 mb-0 text-moon-dim">{intro}</p>
			</div>
			{children}
		</div>
	);
}
