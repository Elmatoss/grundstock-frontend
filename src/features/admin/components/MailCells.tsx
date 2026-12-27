import { m } from "#/paraglide/messages";
import type { OrderMail } from "../api/orders";
import { MAIL_PROGRESS_LABELS, mailLabel } from "../lib/labels";

/** What a mail was, whom it went to, how far it got, and what the mail server said, in its own words. */
export function MailCells({
	template,
	recipient,
	progress,
	reason,
}: Pick<OrderMail, "template" | "recipient" | "progress" | "reason">) {
	return (
		<>
			<td>
				<div className="text-moon">{mailLabel(template)}</div>
				<div className="text-moon-dim">{recipient}</div>
			</td>
			<td>
				<div className="text-moon">{MAIL_PROGRESS_LABELS[progress]()}</div>
				{reason && (
					<div className="max-w-md text-moon-dim">
						{m.admin_mail_reason({ reason })}
					</div>
				)}
			</td>
		</>
	);
}
