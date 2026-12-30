interface AccountPageLayoutProps {
	title: string;
	/** Next to the title. */
	action?: React.ReactNode;
	children: React.ReactNode;
}

/** One of the pages below the tabs of `AccountLayout`. */
export function AccountPageLayout({
	title,
	action,
	children,
}: AccountPageLayoutProps) {
	return (
		<main className="mx-auto flex w-full max-w-2xl flex-col gap-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<h1 className="m-0 font-display text-4xl text-moon">{title}</h1>
				{action}
			</div>
			{children}
		</main>
	);
}
