import { Link } from "@tanstack/react-router";
import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { OrderSummary } from "../api/orders";
import { formatMoment } from "../lib/moment";
import { AdminTable } from "./AdminTable";
import { OrderBuyer } from "./OrderBuyer";
import { OrderStatus } from "./OrderStatus";

interface OrderTableProps {
	orders: readonly OrderSummary[];
	/** Shown when there are none. */
	empty: string;
}

export function OrderTable({ orders, empty }: OrderTableProps) {
	return (
		<AdminTable
			label={m.admin_tab_orders()}
			columns={[
				m.admin_order(),
				m.admin_order_buyer(),
				m.admin_col_status(),
				m.admin_order_total(),
			]}
			empty={empty}
			isEmpty={orders.length === 0}
		>
			{orders.map((order) => (
				<tr key={order.id} className="align-top">
					<td>
						<Link
							to="/admin/bestellungen/$orderId"
							params={{ orderId: order.id }}
							className="font-semibold whitespace-nowrap"
						>
							{order.reference}
						</Link>
						<div className="whitespace-nowrap text-moon-dim">
							{formatMoment(order.createdAt)}
						</div>
					</td>
					<td>
						<OrderBuyer buyer={order.buyer} />
					</td>
					<td>
						<OrderStatus order={order} />
					</td>
					<td className="whitespace-nowrap text-moon">
						{formatCents(order.totalCents)}
					</td>
				</tr>
			))}
		</AdminTable>
	);
}
