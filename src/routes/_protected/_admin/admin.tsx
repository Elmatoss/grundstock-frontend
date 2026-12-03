import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { userListQueryOptions } from "#/features/admin/api/users";
import { AdminPage } from "#/features/admin/components/AdminPage";
import { normalizeUserQuery, zUserSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin")({
	validateSearch: zUserSearch,
	loaderDeps: ({ search }) => normalizeUserQuery(search),
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(userListQueryOptions(deps)),
	head: () =>
		seo({
			title: `${m.admin_title()} — Grundstock Festival`,
			path: "/admin",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: AdminPage,
});
