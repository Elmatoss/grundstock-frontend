import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { UsersPage } from "#/features/admin/components/UsersPage";
import { zUserSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/")({
	// The accounts load on the page, which alone knows the search
	validateSearch: zUserSearch,
	head: () =>
		seo({
			title: `${m.admin_tab_users()} — Grundstock Festival`,
			path: "/admin",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: UsersPage,
});
