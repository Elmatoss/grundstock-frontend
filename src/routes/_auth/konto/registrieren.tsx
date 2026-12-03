import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "#/features/account/components/RegisterPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/registrieren")({
	head: () =>
		seo({
			title: `${m.register_title()} — Grundstock Festival`,
			path: "/konto/registrieren",
			noindex: true,
		}),
	component: RegisterPage,
});
