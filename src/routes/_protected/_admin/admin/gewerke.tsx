import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { teamListQueryOptions } from "#/features/admin/api/teams";
import { TeamsPage } from "#/features/admin/components/TeamsPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/gewerke")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(teamListQueryOptions),
	head: () =>
		seo({
			title: `${m.admin_tab_teams()} — Grundstock Festival`,
			path: "/admin/gewerke",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: TeamsPage,
});
