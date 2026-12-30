import { createFileRoute } from "@tanstack/react-router";
import { AccountOrdersPage } from "#/features/order/components/AccountOrdersPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

// No loader: the page says itself why it can't show something, as after a change
export const Route = createFileRoute("/_protected/konto/bestellungen")({
	head: () =>
		seo({
			title: `${m.account_orders_title()} — Grundstock Festival`,
			path: "/konto/bestellungen",
			noindex: true,
		}),
	component: AccountOrdersPage,
});
