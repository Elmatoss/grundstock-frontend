import { createFileRoute } from "@tanstack/react-router";
import { TicketCodePage } from "#/features/ticket/components/TicketCodePage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/ticket_/code")({
	head: () =>
		seo({
			title: `${m.ticket_code_title()} — Grundstock Festival`,
			path: "/ticket/code",
			noindex: true,
		}),
	component: TicketCodePage,
});
