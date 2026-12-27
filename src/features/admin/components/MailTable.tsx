import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import type { UndeliveredMail } from "../api/mails";
import { formatMoment } from "../lib/moment";
import { AdminTable } from "./AdminTable";
import { MailCells } from "./MailCells";

interface MailTableProps {
	mails: readonly UndeliveredMail[];
	/** Shown when there are none. */
	empty: string;
}

export function MailTable({ mails, empty }: MailTableProps) {
	return (
		<AdminTable
			label={m.admin_mails_title()}
			columns={[
				m.admin_mail(),
				m.admin_mail_progress(),
				m.admin_mail_when(),
				m.admin_order(),
			]}
			empty={empty}
			isEmpty={mails.length === 0}
		>
			{mails.map(({ id, kind, undeliveredAt, order, ...mail }) => (
				<tr key={id} className="align-top">
					<MailCells {...mail} progress={kind} />
					<td className="whitespace-nowrap text-moon-dim">
						{formatMoment(undeliveredAt)}
					</td>
					<td className="text-moon-dim">
						{order ? (
							<Link
								to="/admin/bestellungen/$orderId"
								params={{ orderId: order.id }}
								className="font-semibold whitespace-nowrap"
							>
								{order.reference}
							</Link>
						) : (
							m.admin_mail_no_order()
						)}
					</td>
				</tr>
			))}
		</AdminTable>
	);
}
