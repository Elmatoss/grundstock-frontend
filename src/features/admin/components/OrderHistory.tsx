import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { ORDER_STATUS_LABELS } from "../lib/labels";
import { formatMoment } from "../lib/moment";
import { AdminTable } from "./AdminTable";
import { OrderSection } from "./OrderSection";

/** Nobody is named for the buyer, Mollie or a reservation that ran out. */
function adminName(admin: Order["history"][number]["changedBy"]) {
	if (!admin) return "—";
	const name = [admin.firstName, admin.lastName].filter(Boolean).join(" ");
	return name || m.admin_history_unnamed();
}

export function OrderHistory({ history }: Pick<Order, "history">) {
	return (
		<OrderSection title={m.admin_history()}>
			<AdminTable
				label={m.admin_history()}
				columns={[
					m.admin_history_when(),
					m.admin_col_status(),
					m.admin_history_who(),
				]}
				empty=""
				isEmpty={false}
			>
				{history.map(({ status, buyerChanged, changedAt, changedBy }) => (
					<tr key={`${changedAt}|${status}`}>
						<td className="whitespace-nowrap text-moon-dim">
							{formatMoment(changedAt)}
						</td>
						<td className="text-moon">
							{buyerChanged ? (
								<>
									{m.admin_history_buyer_changed()}
									<div className="text-moon-dim">
										{m.admin_history_status_kept({
											status: ORDER_STATUS_LABELS[status](),
										})}
									</div>
								</>
							) : (
								ORDER_STATUS_LABELS[status]()
							)}
						</td>
						<td className="text-moon-dim">{adminName(changedBy)}</td>
					</tr>
				))}
			</AdminTable>
		</OrderSection>
	);
}
