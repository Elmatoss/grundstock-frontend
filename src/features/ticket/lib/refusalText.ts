import { NotSentError } from "#/features/admin/api/lists";
import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage, retryMinutes } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";

/**
 * Why a holder wasn't changed. Without an answer it's about a name: how one with an address went is said by
 * the page.
 */
export function changeRefusalText(error: unknown) {
	if (error instanceof NotSentError) {
		return error.reason === "changed"
			? m.ticket_change_refused_changed()
			: m.ticket_change_refused_unchecked();
	}
	if (!isApiError(error) || isOutcomeUnknown(error)) {
		return m.ticket_change_unknown();
	}
	switch (error.code) {
		case "INVALID_TOKEN":
			return m.ticket_change_refused_link();
		case "NOT_FOUND":
			return m.ticket_change_refused_gone();
		case "CONFLICT":
			return m.ticket_change_refused_cancelled();
		case "MAIL_UNDER_WAY":
			return m.ticket_change_refused_mail();
		case "TOO_MANY_REQUESTS":
			return error.retryAfter === null
				? m.ticket_change_refused_limit()
				: m.ticket_change_refused_limit_wait({
						minutes: retryMinutes(error.retryAfter),
					});
		default:
			return errorMessage(error);
	}
}
