import { m } from "#/paraglide/messages";
import type { Product } from "../api/products";
import type { ShiftType } from "../api/shifts";

type Requirement = ShiftType["requirement"];

/** Whose shifts a type's are. */
export const REQUIREMENT_LABELS = {
	standard: () => m.admin_requirement_standard(),
	mittelgschaftler: () => m.admin_requirement_mittelgschaftler(),
} satisfies Record<Requirement, () => string>;

export const REQUIREMENTS = Object.keys(REQUIREMENT_LABELS) as [
	Requirement,
	...Requirement[],
];

/** Which shift a product's holder picks. */
export const PRODUCT_SHIFT_LABELS = {
	none: () => m.admin_product_shift_none(),
	standard: () => m.admin_product_shift_standard(),
	mittelgschaftler: () => m.admin_product_shift_mittelgschaftler(),
} satisfies Record<Product["shiftRequirement"], () => string>;

export const PRODUCT_KIND_LABELS = {
	ticket: () => m.admin_kind_ticket(),
	shuttle: () => m.admin_kind_shuttle(),
	merch: () => m.admin_kind_merch(),
	token: () => m.admin_kind_token(),
} satisfies Record<Product["kind"], () => string>;
