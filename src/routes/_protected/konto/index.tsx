import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "#/features/account/components/AccountPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_protected/konto/")({
	head: () =>
		seo({
			title: `${m.account_title()} — Grundstock Festival`,
			path: "/konto",
			noindex: true,
		}),
	component: AccountPage,
});
