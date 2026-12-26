import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureEditionShifts } from "#/features/admin/api/editionShifts";
import { ShiftsPage } from "#/features/admin/components/ShiftsPage";
import { zEditionSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/schichten/")({
	validateSearch: zEditionSearch,
	loaderDeps: ({ search }) => ({ year: search.year }),
	loader: ({ context, deps }) =>
		ensureEditionShifts(context.queryClient, deps.year),
	head: () =>
		seo({
			title: `${m.admin_tab_shifts()} — Grundstock Festival`,
			path: "/admin/schichten",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: ShiftsPage,
});
