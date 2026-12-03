import { m } from "#/paraglide/messages";
import type { Account } from "../api/account";

export type Role = Account["role"];

export const ROLE_LABELS = {
	admin: () => m.role_admin(),
	shift_lead: () => m.role_shift_lead(),
	checkin: () => m.role_checkin(),
	visitor: () => m.role_visitor(),
} satisfies Record<Role, () => string>;

// Every role, most privileged first: the keys of the exhaustive record above
export const ROLES = Object.keys(ROLE_LABELS) as [Role, ...Role[]];

export const LOCALE_LABELS = {
	de: () => m.locale_de(),
	en: () => m.locale_en(),
} satisfies Record<Account["locale"], () => string>;
