import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "#/features/account/components/ForgotPasswordPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/passwort-vergessen")({
	head: () =>
		seo({
			title: `${m.forgot_title()} — Grundstock Festival`,
			path: "/konto/passwort-vergessen",
			noindex: true,
		}),
	component: ForgotPasswordPage,
});
