import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { formatMoment } from "../lib/moment";
import { AdminTable } from "./AdminTable";
import { MailCells } from "./MailCells";
import { OrderSection } from "./OrderSection";
import { ResendTickets } from "./ResendTickets";

/** The mails to the order's buyer and holders, and sending its tickets again. */
export function OrderMails({ order }: { order: Order }) {
	const { mails } = order;
	return (
		<OrderSection title={m.admin_tab_mails()}>
			<ResendTickets key={order.id} order={order} />
			<AdminTable
				label={m.admin_tab_mails()}
				columns={[
					m.admin_mail(),
					m.admin_mail_progress(),
					m.admin_mail_since(),
				]}
				empty={m.admin_order_mails_empty()}
				isEmpty={mails.length === 0}
			>
				{mails.map(({ id, progressedAt, ...mail }) => (
					<tr key={id} className="align-top">
						<MailCells {...mail} />
						<td className="whitespace-nowrap text-moon-dim">
							{formatMoment(progressedAt)}
						</td>
					</tr>
				))}
			</AdminTable>
		</OrderSection>
	);
}
