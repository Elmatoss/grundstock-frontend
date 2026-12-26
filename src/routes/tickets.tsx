import { createFileRoute, redirect } from "@tanstack/react-router";
import { ShopPage } from "#/features/shop/components/ShopPage";
import { seo } from "#/lib/seo";
import { site } from "#/lib/site";
import { m } from "#/paraglide/messages";

// Stable short URL for print/QR/socials. Without our shop it leads to the one elsewhere, or to the
// homepage's tickets section, which says there is none yet.
export const Route = createFileRoute("/tickets")({
	beforeLoad: () => {
		if (site.hasShop) return;
		if (site.ticketUrl) throw redirect({ href: site.ticketUrl });
		throw redirect({ to: "/", hash: "tickets" });
	},
	head: () =>
		seo({
			title: `${m.shop_title()} — Grundstock Festival`,
			description: m.shop_description(),
			path: "/tickets",
		}),
	component: ShopPage,
});
