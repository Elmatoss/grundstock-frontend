import { Button } from "#/components/ui/button";
import type { OrderAccess } from "#/features/order/types";
import { m } from "#/paraglide/messages";

interface EarlierOrdersProps {
	orders: OrderAccess[];
	onOpen: (order: OrderAccess) => void;
}

/** The way back to what was ordered in this tab. */
export function EarlierOrders({ orders, onOpen }: EarlierOrdersProps) {
	if (orders.length === 0) return null;
	return (
		<div className="flex flex-wrap items-center gap-3 text-sm text-moon-dim">
			{m.shop_orders_text()}
			{/* Buttons, not links: the token stays out of the page (D70) */}
			{orders.map((order) => (
				<Button
					key={order.reference}
					variant="outline"
					size="sm"
					onClick={() => onOpen(order)}
				>
					{m.shop_orders_open({ reference: order.reference })}
				</Button>
			))}
		</div>
	);
}
