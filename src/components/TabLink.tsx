import { Link, type LinkProps } from "@tanstack/react-router";

interface TabLinkProps {
	to: LinkProps["to"];
	/** Not for the pages below it, which have tabs of their own. */
	exact?: boolean;
	children: React.ReactNode;
}

export function TabLink({ to, exact = false, children }: TabLinkProps) {
	return (
		<Link
			to={to}
			activeOptions={{ exact, includeSearch: false }}
			className="border-b-2 py-3 text-sm font-semibold no-underline"
			activeProps={{ className: "border-glow text-moon" }}
			inactiveProps={{
				className: "border-transparent text-moon-dim hover:text-moon",
			}}
		>
			{children}
		</Link>
	);
}
