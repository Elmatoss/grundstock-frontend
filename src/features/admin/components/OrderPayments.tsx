import { formatCents, formatDay } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATE_LABELS } from "../lib/labels";
import { formatMoment } from "../lib/moment";
import { centsLeft, paidNothing, paymentState } from "../lib/money";
import { AdminTable } from "./AdminTable";
import { OrderSection } from "./OrderSection";
import { PaymentRefund } from "./PaymentRefund";

/** What came in, and what of it went back: by us, by hand at Mollie or by the buyer's bank. */
export function OrderPayments({ order }: { order: Order }) {
	const { payments } = order;
	return (
		<OrderSection title={m.admin_payments()}>
			<AdminTable
				label={m.admin_payments()}
				columns={[
					m.admin_order_total(),
					m.admin_payment_state(),
					m.admin_payment_paid_at(),
					m.admin_payment_returns(),
				]}
				empty={m.admin_payments_empty()}
				isEmpty={payments.length === 0}
			>
				{payments.map((payment) => {
					const { id, method, amountCents, paidAt, dueDate, refunds } = payment;
					return (
						<tr key={id} className="align-top">
							<td className="whitespace-nowrap">
								<div className="text-moon">{formatCents(amountCents)}</div>
								<div className="text-moon-dim">
									{dueDate
										? m.admin_payment_method_transfer()
										: PAYMENT_METHOD_LABELS[method]()}
								</div>
							</td>
							<td className="text-moon">
								{PAYMENT_STATE_LABELS[paymentState(payment)]()}
								{dueDate && (
									<div className="text-moon-dim">
										{m.admin_order_transfer_by({ date: formatDay(dueDate) })}
									</div>
								)}
								{paidNothing(payment, order) && (
									<div className="text-moon-dim">
										{m.admin_payment_paid_nothing()}
									</div>
								)}
							</td>
							<td className="whitespace-nowrap text-moon-dim">
								{paidAt ? formatMoment(paidAt) : "—"}
							</td>
							<td className="text-moon-dim">
								{refunds.length === 0 ? (
									"—"
								) : (
									<ul className="m-0 flex list-none flex-col gap-2 p-0">
										{refunds.map((refund, index) => (
											// Refunds come without an id, the first one first
											// biome-ignore lint/suspicious/noArrayIndexKey: see above
											<li key={index}>
												<PaymentRefund refund={refund} />
											</li>
										))}
									</ul>
								)}
								{refunds.length > 0 && (
									<p className="mt-2 mb-0 text-moon">
										{m.admin_payment_left({
											amount: formatCents(centsLeft(payment)),
										})}
									</p>
								)}
							</td>
						</tr>
					);
				})}
			</AdminTable>
		</OrderSection>
	);
}
