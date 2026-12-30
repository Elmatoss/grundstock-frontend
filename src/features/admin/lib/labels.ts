import { m } from "#/paraglide/messages";
import type { Invitation } from "../api/invitations";
import type {
	Order,
	OrderMail,
	OrderPayment,
	OrderSummary,
	PaymentRefund,
} from "../api/orders";
import type { Product } from "../api/products";
import type { ShiftType } from "../api/shifts";
import type { PaymentState } from "./money";

type Requirement = ShiftType["requirement"];
type Ticket = NonNullable<Order["lines"][number]["holders"][number]["ticket"]>;

/** Whose shifts a type's are. */
export const REQUIREMENT_LABELS = {
	standard: () => m.admin_requirement_standard(),
	mittelgschaftler: () => m.admin_requirement_mittelgschaftler(),
} satisfies Record<Requirement, () => string>;

export const REQUIREMENTS = Object.keys(REQUIREMENT_LABELS) as [
	Requirement,
	...Requirement[],
];

/** Which shift a product's holder picks. */
export const PRODUCT_SHIFT_LABELS = {
	none: () => m.admin_product_shift_none(),
	standard: () => m.admin_product_shift_standard(),
	mittelgschaftler: () => m.admin_product_shift_mittelgschaftler(),
} satisfies Record<Product["shiftRequirement"], () => string>;

export const PRODUCT_KIND_LABELS = {
	ticket: () => m.admin_kind_ticket(),
	shuttle: () => m.admin_kind_shuttle(),
	merch: () => m.admin_kind_merch(),
	token: () => m.admin_kind_token(),
} satisfies Record<Product["kind"], () => string>;

export const ORDER_STATUS_LABELS = {
	reserved: () => m.admin_order_status_reserved(),
	awaiting_payment: () => m.admin_order_status_awaiting_payment(),
	paid: () => m.admin_order_status_paid(),
	expired: () => m.admin_order_status_expired(),
	cancelled: () => m.admin_order_status_cancelled(),
	refunded: () => m.admin_order_status_refunded(),
} satisfies Record<OrderSummary["status"], () => string>;

export const PAYMENT_METHOD_LABELS = {
	manual: () => m.admin_payment_method_manual(),
	mollie: () => m.admin_payment_method_mollie(),
	free: () => m.admin_payment_method_free(),
} satisfies Record<OrderPayment["method"], () => string>;

export const PAYMENT_STATE_LABELS = {
	open: () => m.admin_payment_state_open(),
	pending: () => m.admin_payment_state_pending(),
	authorized: () => m.admin_payment_state_authorized(),
	cancelled: () => m.admin_payment_state_cancelled(),
	expired: () => m.admin_payment_state_expired(),
	failed: () => m.admin_payment_state_failed(),
	received: () => m.admin_payment_state_received(),
	partly_gone: () => m.admin_payment_state_partly_gone(),
	going_back: () => m.admin_payment_state_going_back(),
	gone: () => m.admin_payment_state_gone(),
} satisfies Record<PaymentState, () => string>;

export const REFUND_KIND_LABELS = {
	automatic: () => m.admin_refund_automatic(),
	manual: () => m.admin_refund_manual(),
	chargeback: () => m.admin_refund_chargeback(),
} satisfies Record<PaymentRefund["kind"], () => string>;

export const REFUND_REASON_LABELS = {
	sold_out: () => m.admin_refund_reason_sold_out(),
	order_cancelled: () => m.admin_refund_reason_order_cancelled(),
	already_paid: () => m.admin_refund_reason_already_paid(),
	invitation_taken: () => m.admin_refund_reason_invitation_taken(),
} satisfies Record<NonNullable<PaymentRefund["reason"]>, () => string>;

export const TICKET_STATUS_LABELS = {
	valid: () => m.admin_ticket_valid(),
	cancelled: () => m.admin_ticket_cancelled(),
} satisfies Record<Ticket["status"], () => string>;

export const INVITATION_STATE_LABELS = {
	open: () => m.admin_invitation_open(),
	used: () => m.admin_invitation_used(),
	revoked: () => m.admin_invitation_revoked(),
	expired: () => m.admin_invitation_expired(),
} satisfies Record<Invitation["state"], () => string>;

/** `sent` isn't "arrived": without a report from the recipient's server, nobody knows. */
export const MAIL_PROGRESS_LABELS = {
	pending: () => m.admin_mail_pending(),
	sent: () => m.admin_mail_sent(),
	delivered: () => m.admin_mail_delivered(),
	failed: () => m.admin_mail_failed(),
	bounced: () => m.admin_mail_bounced(),
} satisfies Record<OrderMail["progress"], () => string>;

const MAIL_LABELS = new Map<string, () => string>([
	["order-confirmation", m.admin_mail_order_confirmation],
	["ticket-holder", m.admin_mail_ticket_holder],
	["invitation", m.admin_mail_invitation],
	["payment-refunded", m.admin_mail_payment_refunded],
	["transfer-reserved", m.admin_mail_transfer_reserved],
	["transfer-reminder", m.admin_mail_transfer_reminder],
	["transfer-ended", m.admin_mail_transfer_ended],
	["verify-email", m.admin_mail_verify_email],
	["account-exists", m.admin_mail_account_exists],
	["magic-link", m.admin_mail_magic_link],
	["reset-password", m.admin_mail_reset_password],
	["email-change", m.admin_mail_email_change],
	["email-changed", m.admin_mail_email_changed],
	["password-changed", m.admin_mail_password_changed],
	["payment-sync-failed", m.admin_mail_payment_sync_failed],
	["refund-failed", m.admin_mail_refund_failed],
	["payment-returned", m.admin_mail_payment_returned],
	["mail-undelivered", m.admin_mail_undelivered],
	["test", m.admin_mail_test],
]);

/** What kind of mail it is. The API's name for it can be an old one, or newer than this page. */
export function mailLabel(template: string) {
	return MAIL_LABELS.get(template)?.() ?? m.admin_mail_other({ template });
}
