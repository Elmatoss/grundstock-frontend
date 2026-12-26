import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureEditionProducts } from "#/features/admin/api/editionProducts";
import { ProductsPage } from "#/features/admin/components/ProductsPage";
import { zEditionSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/produkte")({
	validateSearch: zEditionSearch,
	loaderDeps: ({ search }) => ({ year: search.year }),
	loader: ({ context, deps }) =>
		ensureEditionProducts(context.queryClient, deps.year),
	head: () =>
		seo({
			title: `${m.admin_tab_products()} — Grundstock Festival`,
			path: "/admin/produkte",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: ProductsPage,
});
