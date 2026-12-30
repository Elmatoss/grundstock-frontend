import { formatDay } from "#/features/order/lib/format";
import { isDayOver } from "#/features/order/lib/transfer";
import { m } from "#/paraglide/messages";

/** The order before waits for a transfer until `dueDate`, or for its last days beyond that. */
export function transferText(dueDate: string, loadedAt: number) {
	const date = formatDay(dueDate);
	return isDayOver(dueDate, loadedAt)
		? m.invitation_transfer_overdue({ date })
		: m.invitation_transfer_waiting({ date });
}
