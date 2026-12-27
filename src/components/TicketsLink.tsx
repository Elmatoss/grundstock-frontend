import { localizeHref } from "#/paraglide/runtime";

interface TicketsLinkProps {
	className?: string;
	children: React.ReactNode;
}

/**
 * To our shop, so only for where `site.hasShop` is on. A plain anchor, because the Worker's request count
 * is the ticket-conversion metric (docs/PLAN.md §8).
 */
export function TicketsLink({ className, children }: TicketsLinkProps) {
	return (
		<a href={localizeHref("/tickets")} className={className}>
			{children}
		</a>
	);
}
