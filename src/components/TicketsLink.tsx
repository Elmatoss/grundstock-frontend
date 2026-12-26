import { site } from "#/lib/site";
import { localizeHref } from "#/paraglide/runtime";

/** Without either, a link to the tickets renders "Infos folgen bald" or nothing. */
export const HAS_TICKETS = site.hasShop || site.ticketUrl !== null;

interface TicketsLinkProps {
	className?: string;
	children: React.ReactNode;
}

/**
 * To /tickets: our shop, or the one elsewhere that it redirects to, in a tab of its own. A plain anchor,
 * because the Worker's request count is the ticket-conversion metric (docs/PLAN.md §8).
 */
export function TicketsLink({ className, children }: TicketsLinkProps) {
	return (
		<a
			href={localizeHref("/tickets")}
			className={className}
			{...(!site.hasShop && { target: "_blank", rel: "noopener noreferrer" })}
		>
			{children}
		</a>
	);
}
