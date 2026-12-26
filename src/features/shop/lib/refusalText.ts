import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { isOutcomeUnknown, NotOrderedError } from "../api/shop";
import { wasSignedIn } from "./refusal";

/** Why nothing was ordered, or that we don't know whether it was. */
export function refusalText(error: unknown) {
	if (error instanceof NotOrderedError) {
		return error.reason === "other_account"
			? m.shop_refused_other_account()
			: errorMessage(error.cause);
	}
	if (!isApiError(error) || isOutcomeUnknown(error)) {
		return m.shop_outcome_unknown();
	}
	switch (error.code) {
		case "ALTCHA_FAILED":
			return m.shop_refused_altcha();
		case "PRICE_CHANGED":
			return m.shop_price_changed();
		case "SALE_CLOSED":
			return m.shop_refused_sale_closed();
		case "SOLD_OUT":
			return m.shop_refused_sold_out();
		case "UNAUTHENTICATED":
			return m.shop_refused_signed_out();
		case "VALIDATION_FAILED":
			return wasSignedIn(error.errors)
				? m.shop_refused_signed_in()
				: m.shop_refused_validation();
		default:
			return errorMessage(error);
	}
}
