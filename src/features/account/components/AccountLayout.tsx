import { Outlet } from "@tanstack/react-router";
import { TabLink } from "#/components/TabLink";
import { m } from "#/paraglide/messages";

/** What every page of one's own account has around it: the way to the others. */
export function AccountLayout() {
	return (
		<div className="page-wrap flex flex-1 flex-col gap-10 py-12 sm:py-16">
			<nav
				aria-label={m.account_title()}
				className="flex flex-wrap gap-6 border-b border-border"
			>
				<TabLink to="/konto" exact>
					{m.account_tab_account()}
				</TabLink>
				<TabLink to="/konto/tickets">{m.account_tab_tickets()}</TabLink>
				<TabLink to="/konto/bestellungen">{m.account_tab_orders()}</TabLink>
			</nav>
			<Outlet />
		</div>
	);
}
