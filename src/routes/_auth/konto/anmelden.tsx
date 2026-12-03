import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LoginPage } from "#/features/account/components/LoginPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/anmelden")({
	// Where to go once signed in; checked with safeRedirect before it's used
	validateSearch: z.object({
		redirect: z.string().optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.login_title()} — Grundstock Festival`,
			path: "/konto/anmelden",
			noindex: true,
		}),
	component: LoginPage,
});
