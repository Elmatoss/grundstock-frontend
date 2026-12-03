import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ConfirmRegistrationPage } from "#/features/account/components/ConfirmRegistrationPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/registrierung-bestaetigen")({
	// The token from the mailed link; posted on a click, never on load
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.confirm_registration_title()} — Grundstock Festival`,
			path: "/konto/registrierung-bestaetigen",
			noindex: true,
		}),
	component: ConfirmRegistrationPage,
});
