import { localizeHref } from "#/paraglide/runtime";
import type { OrderAccess } from "../types";

/** The order page's address, with the token in it: only for leaveFor(), never for a link (D70). */
export function orderHref({ reference, token }: OrderAccess) {
	return `${localizeHref("/bestellung")}?${new URLSearchParams({ reference, token })}`;
}
