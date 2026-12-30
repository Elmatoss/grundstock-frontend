import { createFileRoute } from "@tanstack/react-router";
import { AccountTicketsPage } from "#/features/ticket/components/AccountTicketsPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

// No loader: the page says itself why it can't show something, as after a change
export const Route = createFileRoute("/_protected/konto/tickets")({
	head: () =>
		seo({
			title: `${m.account_tickets_title()} — Grundstock Festival`,
			path: "/konto/tickets",
			noindex: true,
		}),
	component: AccountTicketsPage,
});
