import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { NotSentError } from "../api/lists";

const NOT_SENT = {
	exists: () => m.admin_resend_new_mails(),
	changed: () => m.admin_resend_buyer_changed(),
	list_unknown: () => m.admin_resend_order_unknown(),
} satisfies Record<NotSentError["reason"], () => string>;

/** Why the tickets weren't sent again, or that nobody knows. */
export function resendRefusalText(error: Error) {
	if (error instanceof NotSentError) {
		return NOT_SENT[error.reason]();
	}
	if (isOutcomeUnknown(error)) return m.admin_resend_no_answer();
	if (isApiError(error, "CONFLICT")) return m.admin_resend_conflict();
	if (isApiError(error, "NOT_FOUND")) return m.admin_order_missing();
	return errorMessage(error);
}

/** Whether the tickets may have gone out all the same. */
export function mayHaveBeenSent(error: unknown) {
	return !(error instanceof NotSentError) && isOutcomeUnknown(error);
}
