import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { editionListQueryOptions } from "#/features/admin/api/editions";
import { OrdersPage } from "#/features/admin/components/OrdersPage";
import { zEditionSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/bestellungen/")({
	validateSearch: zEditionSearch,
	// The orders themselves load on the page, which alone knows the search
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(editionListQueryOptions),
	head: () =>
		seo({
			title: `${m.admin_tab_orders()} — Grundstock Festival`,
			path: "/admin/bestellungen",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: OrdersPage,
});
