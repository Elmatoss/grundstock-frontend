import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ResetPasswordPage } from "#/features/account/components/ResetPasswordPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/passwort-zuruecksetzen")({
	// The token from the mailed link; posted on a click, never on load
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.reset_password_title()} — Grundstock Festival`,
			path: "/konto/passwort-zuruecksetzen",
			noindex: true,
		}),
	component: ResetPasswordPage,
});
