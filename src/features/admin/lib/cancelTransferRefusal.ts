import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";

/** Why an order that waits for a transfer wasn't cancelled, or that nobody knows. */
export function cancelTransferRefusal(error: Error) {
	// A 502 too: it may be a proxy's, with the order cancelled all the same
	if (isOutcomeUnknown(error)) return m.admin_cancel_transfer_no_answer();
	if (isApiError(error, "CONFLICT")) return m.admin_cancel_transfer_conflict();
	if (isApiError(error, "PAYMENT_UNDER_WAY")) {
		return m.admin_cancel_transfer_under_way();
	}
	return errorMessage(error);
}
