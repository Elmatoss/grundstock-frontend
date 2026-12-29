import { m } from "#/paraglide/messages";
import { ApiError, type ErrorCode } from "./errors";

const MESSAGES = {
	ALTCHA_FAILED: () => m.error_altcha_failed(),
	BAD_GATEWAY: () => m.error_bad_gateway(),
	BAD_REQUEST: () => m.error_bad_request(),
	CAPACITY_TOO_LOW: () => m.error_capacity_too_low(),
	CONFLICT: () => m.error_conflict(),
	EDITION_YEAR_TAKEN: () => m.error_edition_year_taken(),
	EMAIL_TAKEN: () => m.error_email_taken(),
	FORBIDDEN: () => m.error_forbidden(),
	INTERNAL: () => m.error_internal(),
	INVALID_CREDENTIALS: () => m.error_invalid_credentials(),
	INVALID_TOKEN: () => m.error_invalid_token(),
	INVITATION_TAKEN: () => m.error_invitation_taken(),
	LAST_ADMIN: () => m.error_last_admin(),
	MAIL_UNDER_WAY: () => m.error_mail_under_way(),
	NOT_FOUND: () => m.error_not_found(),
	PAYMENT_UNDER_WAY: () => m.error_payment_under_way(),
	PRICE_CHANGED: () => m.error_price_changed(),
	PRODUCT_IN_USE: () => m.error_product_in_use(),
	SALE_CLOSED: () => m.error_sale_closed(),
	SHIFT_IN_USE: () => m.error_shift_in_use(),
	SHIFT_TYPE_IN_USE: () => m.error_shift_type_in_use(),
	SOLD_OUT: () => m.error_sold_out(),
	TEAM_SLUG_TAKEN: () => m.error_team_slug_taken(),
	TOO_MANY_REQUESTS: () => m.error_too_many_requests(),
	TRANSFER_OPEN: () => m.error_transfer_open(),
	TRANSFER_UNAVAILABLE: () => m.error_transfer_unavailable(),
	UNAUTHENTICATED: () => m.error_unauthenticated(),
	UNAVAILABLE: () => m.error_unavailable(),
	UNPROCESSABLE: () => m.error_unprocessable(),
	VALIDATION_FAILED: () => m.error_validation_failed(),
	WRONG_PASSWORD: () => m.error_wrong_password(),
} satisfies Record<ErrorCode, () => string>;

/** Whole minutes to wait, at least one: "in 0 minutes" reads like a bug. */
export function retryMinutes(seconds: number) {
	return Math.max(1, Math.ceil(seconds / 60));
}

/** The text to show for a failed API call. */
export function errorMessage(error: unknown): string {
	if (error instanceof ApiError) {
		if (error.code === "TOO_MANY_REQUESTS" && error.retryAfter !== null) {
			return m.error_too_many_requests_wait({
				minutes: retryMinutes(error.retryAfter),
			});
		}
		return MESSAGES[error.code]();
	}
	// fetch rejects (a TypeError) when the API can't be reached at all
	return m.error_network();
}
