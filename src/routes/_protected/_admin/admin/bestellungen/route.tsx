import { createFileRoute, Outlet } from "@tanstack/react-router";
import { OrderSearchProvider } from "#/features/admin/hooks/useOrderSearch";

export const Route = createFileRoute("/_protected/_admin/admin/bestellungen")({
	component: () => (
		<OrderSearchProvider>
			<Outlet />
		</OrderSearchProvider>
	),
});
