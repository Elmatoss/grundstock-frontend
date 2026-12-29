import { m } from "#/paraglide/messages";
import type { OrderViewKind } from "./orderView";

interface ViewText {
	title: () => string;
	/** `amount`: what we give back of a payment that couldn't pay the order. `date`: a transfer's last day. */
	text: (params: { amount: string; date: string }) => string;
}

export const VIEW_TEXT: Record<OrderViewKind, ViewText> = {
	reserved: {
		title: () => m.order_reserved_title(),
		text: () => m.order_reserved_text(),
	},
	checking: {
		title: () => m.order_checking_title(),
		text: () => m.order_checking_text(),
	},
	payment_confirming: {
		title: () => m.order_payment_confirming_title(),
		text: () => m.order_payment_confirming_text(),
	},
	payment_open: {
		title: () => m.order_payment_open_title(),
		text: () => m.order_payment_open_text(),
	},
	payment_processing: {
		title: () => m.order_payment_processing_title(),
		text: () => m.order_payment_processing_text(),
	},
	payment_cancelled: {
		title: () => m.order_payment_cancelled_title(),
		text: () => m.order_payment_cancelled_text(),
	},
	payment_expired: {
		title: () => m.order_payment_expired_title(),
		text: () => m.order_payment_expired_text(),
	},
	payment_failed: {
		title: () => m.order_payment_failed_title(),
		text: () => m.order_payment_failed_text(),
	},
	payment_returned: {
		title: () => m.order_payment_returned_title(),
		text: () => m.order_payment_returned_text(),
	},
	transfer_waiting: {
		title: () => m.order_transfer_waiting_title(),
		text: (params) => m.order_transfer_waiting_text(params),
	},
	transfer_overdue: {
		title: () => m.order_transfer_overdue_title(),
		text: () => m.order_transfer_overdue_text(),
	},
	transfer_expired: {
		title: () => m.order_expired_title(),
		text: () => m.order_transfer_expired_text(),
	},
	transfer_cancelled: {
		title: () => m.order_cancelled_title(),
		text: () => m.order_transfer_cancelled_text(),
	},
	late: {
		title: () => m.order_late_title(),
		text: () => m.order_late_text(),
	},
	expired: {
		title: () => m.order_expired_title(),
		text: () => m.order_expired_text(),
	},
	expired_sold_out: {
		title: () => m.order_expired_title(),
		text: () => m.order_expired_sold_out_text(),
	},
	expired_returned: {
		title: () => m.order_expired_title(),
		text: () => m.order_expired_returned_text(),
	},
	expired_refund: {
		title: () => m.order_expired_refund_title(),
		text: (params) => m.order_expired_refund_text(params),
	},
	paid: {
		title: () => m.order_paid_title(),
		text: () => m.order_paid_text(),
	},
	paid_open: {
		title: () => m.order_paid_title(),
		text: () => m.order_paid_open_text(),
	},
	paid_processing: {
		title: () => m.order_paid_title(),
		text: () => m.order_paid_processing_text(),
	},
	paid_refund: {
		title: () => m.order_paid_title(),
		text: (params) => m.order_paid_refund_text(params),
	},
	cancelled: {
		title: () => m.order_cancelled_title(),
		text: () => m.order_cancelled_text(),
	},
	cancelled_open: {
		title: () => m.order_cancelled_title(),
		text: () => m.order_cancelled_open_text(),
	},
	cancelled_processing: {
		title: () => m.order_cancelled_title(),
		text: () => m.order_cancelled_processing_text(),
	},
	cancelled_returned: {
		title: () => m.order_cancelled_title(),
		text: () => m.order_cancelled_returned_text(),
	},
	cancelled_refund: {
		title: () => m.order_cancelled_title(),
		text: (params) => m.order_cancelled_refund_text(params),
	},
	refunded: {
		title: () => m.order_refunded_title(),
		text: () => m.order_refunded_text(),
	},
	refunded_refund: {
		title: () => m.order_refunded_title(),
		text: (params) => m.order_refunded_refund_text(params),
	},
};
