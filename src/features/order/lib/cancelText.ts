import { m } from "#/paraglide/messages";
import type { OrderStatus } from "../types";
import { isTransferOpen } from "./transfer";

/** What cancelling comes to. Late money can still issue an invitation's ticket (D84). */
export function cancelText(order: OrderStatus) {
	const isTransfer = isTransferOpen(order);
	if (order.byInvitation) {
		return {
			consequence: m.order_invitation_cancel_text(),
			warning: isTransfer
				? m.order_invitation_cancel_transfer()
				: m.order_invitation_cancel_open(),
		};
	}
	return {
		consequence: m.order_cancel_text(),
		warning: isTransfer ? m.order_cancel_transfer() : m.order_cancel_open(),
	};
}
