import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ConfirmEmailPage } from "#/features/account/components/ConfirmEmailPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/email-bestaetigen")({
	// The token from the mailed link; posted on a click, never on load
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.confirm_email_title()} — Grundstock Festival`,
			path: "/konto/email-bestaetigen",
			noindex: true,
		}),
	component: ConfirmEmailPage,
});
