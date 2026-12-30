import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureEditionInvitations } from "#/features/admin/api/editionInvitations";
import { InvitationsPage } from "#/features/admin/components/InvitationsPage";
import { zInvitationSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/einladungen")({
	validateSearch: zInvitationSearch,
	loaderDeps: ({ search }) => ({ year: search.year }),
	loader: ({ context, deps }) =>
		ensureEditionInvitations(context.queryClient, deps.year),
	head: () =>
		seo({
			title: `${m.admin_tab_invitations()} — Grundstock Festival`,
			path: "/admin/einladungen",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: InvitationsPage,
});
