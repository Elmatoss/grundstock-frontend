import { formatMoment } from "#/features/admin/lib/moment";
import { m } from "#/paraglide/messages";
import { formatDay } from "../lib/format";
import { isDayOver } from "../lib/transfer";
import type { AccountOrder } from "../types";

interface UnpaidNoteProps {
	order: AccountOrder;
	loadedAt: number;
}

/** Until when an order waits for its money. It takes the order's own page to pay or cancel it. */
export function UnpaidNote({
	order: { status, reservedUntil, transferDueDate },
	loadedAt,
}: UnpaidNoteProps) {
	if (status !== "reserved" && status !== "awaiting_payment") return null;
	if (transferDueDate === null) {
		return (
			<p className="m-0 text-sm text-moon-dim">
				{m.account_order_reserved({ date: formatMoment(reservedUntil) })}{" "}
				{m.account_order_own_page()}
			</p>
		);
	}
	return (
		<p className="m-0 text-sm text-moon-dim">
			{isDayOver(transferDueDate, loadedAt)
				? m.account_order_transfer_overdue({ date: formatDay(transferDueDate) })
				: `${m.account_order_transfer({ date: formatDay(transferDueDate) })} ${m.account_order_own_page()}`}
		</p>
	);
}
