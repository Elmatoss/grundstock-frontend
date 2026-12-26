import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { errorMessage } from "#/lib/api/error-message";
import { ApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { NotSentError } from "../api/lists";

/** Why a change wasn't made, or that nobody knows. */
export function refusalText(error: unknown) {
	if (error instanceof NotSentError) {
		return error.reason === "exists"
			? m.admin_refused_exists()
			: m.admin_refused_list_unknown();
	}
	if (isOutcomeUnknown(error)) return m.admin_outcome_unknown();
	return errorMessage(error);
}

/**
 * The text for a field the API refused by its path, "name.de" for one. A path without a field of its own
 * (`description`) counts for the ones below it.
 */
export function refusedField(error: unknown, field: string) {
	if (!(error instanceof ApiError)) return undefined;
	const isRefused = error.errors.some(
		({ path }) => path === field || field.startsWith(`${path}.`),
	);
	return isRefused ? m.admin_field_refused() : undefined;
}
