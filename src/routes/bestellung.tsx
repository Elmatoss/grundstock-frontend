import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { OrderPage } from "#/features/order/components/OrderPage";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/bestellung")({
	validateSearch: z.object({
		reference: z.string().max(32).optional().catch(undefined),
		token: z.string().max(128).optional().catch(undefined),
	}),
	head: () =>
		seo({
			title: `${m.order_page_title()} — Grundstock Festival`,
			path: "/bestellung",
			noindex: true,
		}),
	component: OrderPage,
});
