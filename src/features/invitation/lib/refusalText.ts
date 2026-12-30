import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";

interface Attempt {
	isFree: boolean;
	/** The order before was waiting for a transfer, which the new one ends. */
	hadTransfer: boolean;
}

/** Why nothing was ordered with an invitation, or that we don't know whether it was. */
export function refusalText(error: unknown, { isFree, hadTransfer }: Attempt) {
	if (!isApiError(error) || isOutcomeUnknown(error)) {
		if (hadTransfer) return m.invitation_outcome_unknown_transfer();
		return isFree
			? m.invitation_outcome_unknown_free()
			: m.invitation_outcome_unknown();
	}
	switch (error.code) {
		case "PAYMENT_UNDER_WAY":
			return m.invitation_refused_payment_under_way();
		case "PRICE_CHANGED":
			return m.shop_price_changed();
		case "SOLD_OUT":
			return m.invitation_refused_sold_out();
		default:
			return errorMessage(error);
	}
}
