import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { InvitationPage } from "#/features/invitation/components/InvitationPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

// Where an invitation's mail leads, so the path is fixed (D84). Not below /tickets, which leads away
// while the shop is off: invitations go out before the presale
export const Route = createFileRoute("/tickets_/einladung")({
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.invitation_page_title()} — Grundstock Festival`,
			path: "/tickets/einladung",
			noindex: true,
		}),
	component: InvitationPage,
});
