import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { undeliveredMailsQueryOptions } from "#/features/admin/api/mails";
import { MailsPage } from "#/features/admin/components/MailsPage";
import { zMailSearch } from "#/features/admin/types";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/_admin/admin/mails")({
	validateSearch: zMailSearch,
	loaderDeps: ({ search }) => ({ offset: search.offset }),
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(
			undeliveredMailsQueryOptions(deps.offset),
		),
	head: () =>
		seo({
			title: `${m.admin_mails_title()} — Grundstock Festival`,
			path: "/admin/mails",
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	component: MailsPage,
});
