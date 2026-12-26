import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TicketPage } from "#/features/ticket/components/TicketPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

// Where a ticket's manage link leads. The path can't change once one is out (D54)
export const Route = createFileRoute("/ticket")({
	validateSearch: z.object({
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.ticket_page_title()} — Grundstock Festival`,
			path: "/ticket",
			noindex: true,
		}),
	component: TicketPage,
});
