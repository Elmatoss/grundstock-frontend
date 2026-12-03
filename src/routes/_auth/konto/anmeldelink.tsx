import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { MagicLinkPage } from "#/features/account/components/MagicLinkPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_auth/konto/anmeldelink")({
	// The token from the mailed link; posted on a click, never on load
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.magic_link_title()} — Grundstock Festival`,
			path: "/konto/anmeldelink",
			noindex: true,
		}),
	component: MagicLinkPage,
});
