import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { NotSentError } from "../api/lists";
import { refusalText } from "./refusal";

/** Why nobody was invited, or that nobody knows. */
export function inviteRefusal(error: Error) {
	if (error instanceof NotSentError && error.reason === "exists") {
		return m.admin_invite_exists();
	}
	if (isApiError(error, "SOLD_OUT")) return m.admin_invite_sold_out();
	return refusalText(error);
}

/** Why no new link was sent, or that nobody knows. */
export function resendInvitationRefusal(error: Error) {
	if (isOutcomeUnknown(error)) return m.admin_invitation_resend_no_answer();
	if (isApiError(error, "SOLD_OUT")) {
		return m.admin_invitation_resend_sold_out();
	}
	if (isApiError(error, "INVITATION_TAKEN")) {
		return m.admin_invitation_resend_taken();
	}
	if (isApiError(error, "CONFLICT")) {
		return m.admin_invitation_resend_deleted();
	}
	return errorMessage(error);
}

/** Why an invitation wasn't revoked, or that nobody knows. */
export function revokeInvitationRefusal(error: Error) {
	// A 502 too: it may be a proxy's, with the invitation revoked all the same
	if (isOutcomeUnknown(error)) return m.admin_invitation_revoke_no_answer();
	if (isApiError(error, "INVITATION_TAKEN")) {
		return m.admin_invitation_revoke_used();
	}
	if (isApiError(error, "PAYMENT_UNDER_WAY")) {
		return m.admin_invitation_revoke_under_way();
	}
	return errorMessage(error);
}
