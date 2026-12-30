import { Link, Outlet } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";

const API_URL = import.meta.env.VITE_API_URL;

const TABS = [
	{ to: "/admin", label: () => m.admin_tab_users(), exact: true },
	{ to: "/admin/festivals", label: () => m.admin_tab_editions() },
	{ to: "/admin/gewerke", label: () => m.admin_tab_teams() },
	{ to: "/admin/schichten", label: () => m.admin_tab_shifts() },
	{ to: "/admin/produkte", label: () => m.admin_tab_products() },
	{ to: "/admin/bestellungen", label: () => m.admin_tab_orders() },
	{ to: "/admin/einladungen", label: () => m.admin_tab_invitations() },
	{ to: "/admin/mails", label: () => m.admin_tab_mails() },
] as const;

/** What every admin page has around it: the way to the others. */
export function AdminLayout() {
	return (
		<div className="page-wrap flex flex-1 flex-col gap-10 py-12 sm:py-16">
			<div className="flex flex-wrap items-center justify-between gap-4 border-b border-border">
				<nav aria-label={m.admin_title()} className="flex flex-wrap gap-6">
					{TABS.map(({ to, label, ...tab }) => (
						<Link
							key={to}
							to={to}
							activeOptions={{ exact: "exact" in tab, includeSearch: false }}
							className="border-b-2 py-3 text-sm font-semibold no-underline"
							activeProps={{ className: "border-glow text-moon" }}
							inactiveProps={{
								className: "border-transparent text-moon-dim hover:text-moon",
							}}
						>
							{label()}
						</Link>
					))}
				</nav>
				<nav aria-label={m.admin_tools()} className="flex flex-wrap gap-3 pb-2">
					<a
						href={`${API_URL}/admin/queues`}
						target="_blank"
						rel="noopener noreferrer"
						className="btn btn-secondary btn-sm no-underline"
					>
						{m.admin_queues_link()}
					</a>
					<a
						href={`${API_URL}/doc`}
						target="_blank"
						rel="noopener noreferrer"
						className="btn btn-secondary btn-sm no-underline"
					>
						{m.admin_doc_link()}
					</a>
					<Link to="/konto" className="btn btn-ghost btn-sm no-underline">
						{m.account_title()}
					</Link>
				</nav>
			</div>
			<Outlet />
		</div>
	);
}
