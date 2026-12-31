import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureEditionSales } from "#/features/admin/api/editionSales";
import { SalesPage } from "#/features/admin/components/SalesPage";
import { zEditionSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/auswertung")({
	validateSearch: zEditionSearch,
	loaderDeps: ({ search }) => ({ year: search.year }),
	loader: ({ context, deps }) =>
		ensureEditionSales(context.queryClient, deps.year),
	head: () =>
		seo({
			title: `${m.admin_tab_sales()} — Grundstock Festival`,
			path: "/admin/auswertung",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: SalesPage,
});
