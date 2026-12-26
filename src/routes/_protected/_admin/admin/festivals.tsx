import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { editionListQueryOptions } from "#/features/admin/api/editions";
import { EditionsPage } from "#/features/admin/components/EditionsPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/festivals")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(editionListQueryOptions),
	head: () =>
		seo({
			title: `${m.admin_tab_editions()} — Grundstock Festival`,
			path: "/admin/festivals",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: EditionsPage,
});
