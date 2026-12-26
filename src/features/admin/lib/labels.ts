import { m } from "#/paraglide/messages";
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
