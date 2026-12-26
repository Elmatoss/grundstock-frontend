import { formatCents } from "#/features/order/lib/format";
import {
	formatRate,
	formatShiftTime,
	localized,
} from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { TICKET_STATUS_LABELS } from "../lib/labels";
import { AdminTable } from "./AdminTable";
import { OrderSection } from "./OrderSection";

/** What was ordered, and for whom: every ticket has its holder. */
export function OrderLines({ lines }: Pick<Order, "lines">) {
	return (
		<OrderSection title={m.admin_order_tickets()}>
			{lines.map((line, index) => (
				// A product whose tickets cross a price tier has two lines
				// biome-ignore lint/suspicious/noArrayIndexKey: see above
				<div key={index} className="flex flex-col gap-3">
					<div>
						<h3 className="m-0 text-base font-semibold text-moon">
							{localized(line.productName)}
						</h3>
						<p className="mt-1 mb-0 text-sm text-moon-dim">
							{m.admin_order_price({
								count: line.holders.length,
								price: formatCents(line.unitPriceCents),
								rate: formatRate(line.vatRateBp),
							})}
						</p>
					</div>
					<AdminTable
						label={localized(line.productName)}
						columns={[
							m.admin_order_holder(),
							m.admin_order_shift(),
							m.admin_order_ticket(),
						]}
						empty=""
						isEmpty={false}
					>
						{line.holders.map(
							({ firstName, lastName, email, shift, ticket }, index) => (
								// Holders have no id of their own, and neither their number nor their order changes
								// biome-ignore lint/suspicious/noArrayIndexKey: see above
								<tr key={index} className="align-top">
									<td>
										<div className="text-moon">{`${firstName} ${lastName}`}</div>
										<div className="text-moon-dim">
											{/* Only a paid ticket's address can be gone with its account */}
											{email ??
												(ticket
													? m.admin_order_ticket_no_address()
													: m.admin_order_ticket_to_buyer())}
										</div>
									</td>
									<td className="text-moon-dim">
										{shift ? (
											<>
												<div className="text-moon">{localized(shift.name)}</div>
												<div>{formatShiftTime(shift)}</div>
											</>
										) : (
											m.admin_order_no_shift()
										)}
									</td>
									<td className="text-moon-dim">
										{ticket ? (
											<>
												<div className="font-mono text-moon">{ticket.code}</div>
												<div>{TICKET_STATUS_LABELS[ticket.status]()}</div>
											</>
										) : (
											m.admin_order_ticket_none()
										)}
									</td>
								</tr>
							),
						)}
					</AdminTable>
				</div>
			))}
		</OrderSection>
	);
}
