import { formatDay } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { OrderSummary } from "../api/orders";
import { ORDER_STATUS_LABELS } from "../lib/labels";
import { formatMoment } from "../lib/moment";

/** Goes by the order alone: a payment that says `paid` may not have paid it (D67). */
export function OrderStatus({
	order: { status, reservedUntil, transferDueDate },
}: {
	order: Pick<OrderSummary, "status" | "reservedUntil" | "transferDueDate">;
}) {
	return (
		<>
			<span className="text-moon">
				{status === "reserved"
					? m.admin_order_reserved_until({ date: formatMoment(reservedUntil) })
					: ORDER_STATUS_LABELS[status]()}
			</span>
			{transferDueDate && (
				<div className="text-moon-dim">
					{m.admin_order_transfer_by({ date: formatDay(transferDueDate) })}
				</div>
			)}
		</>
	);
}
