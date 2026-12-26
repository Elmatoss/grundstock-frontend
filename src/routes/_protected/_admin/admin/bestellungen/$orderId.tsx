import { createFileRoute } from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { ensureOrder } from "#/features/admin/api/orders";
import { OrderDetailPage } from "#/features/admin/components/OrderDetailPage";
import { OrderMissing } from "#/features/admin/components/OrderMissing";
import { seo } from "#/lib/seo";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_protected/_admin/admin/bestellungen/$orderId",
)({
	loader: ({ context, params }) =>
		ensureOrder(context.queryClient, params.orderId),
	// No reference in it: the title is in the browser's history
	head: ({ params }) =>
		seo({
			title: `${m.admin_order()} — Grundstock Festival`,
			path: `/admin/bestellungen/${params.orderId}`,
			noindex: true,
		}),
	errorComponent: PageError,
	pendingComponent: PagePending,
	notFoundComponent: OrderMissing,
	component: OrderDetailPage,
});
