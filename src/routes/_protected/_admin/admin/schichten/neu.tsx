import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureEditionShifts } from "#/features/admin/api/editionShifts";
import { NewShiftsPage } from "#/features/admin/components/NewShiftsPage";
import { zNewShiftsSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/schichten/neu")({
	validateSearch: zNewShiftsSearch,
	loaderDeps: ({ search }) => ({ year: search.year }),
	loader: ({ context, deps }) =>
		ensureEditionShifts(context.queryClient, deps.year),
	head: () =>
		seo({
			title: `${m.admin_new_shifts_title()} — Grundstock Festival`,
			path: "/admin/schichten/neu",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: NewShiftsPage,
});
