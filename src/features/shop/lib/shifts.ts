import type { Cart, ShiftRequirement, ShopProduct, TeamShifts } from "../types";

type ShiftType = TeamShifts["shiftTypes"][number];

export interface PickedShift {
	shift: ShiftType["shifts"][number];
	type: ShiftType;
	team: TeamShifts;
}

/** The shifts to pick from, by requirement; one that hasn't loaded is missing. */
export type ShiftsByRequirement = Partial<
	Record<ShiftRequirement, TeamShifts[]>
>;

export function findShift(
	teams: readonly TeamShifts[] | undefined,
	shiftId: string,
): PickedShift | null {
	for (const team of teams ?? []) {
		for (const type of team.shiftTypes) {
			const shift = type.shifts.find(({ id }) => id === shiftId);
			if (shift) return { shift, type, team };
		}
	}
	return null;
}

export function shiftsFor(
	{ shiftRequirement }: ShopProduct,
	shifts: ShiftsByRequirement,
) {
	return shiftRequirement === "none" ? undefined : shifts[shiftRequirement];
}

export function requirementsOf({ lines }: Cart): ShiftRequirement[] {
	const needed = lines.flatMap(({ product: { shiftRequirement } }) =>
		shiftRequirement === "none" ? [] : [shiftRequirement],
	);
	return [...new Set(needed)];
}

/** How many of the cart's holders have a place in each shift. */
export function countPicks({ lines }: Cart, withoutPlace: ReadonlySet<string>) {
	const picks = new Map<string, number>();
	for (const { id, shiftId } of lines.flatMap(({ holders }) => holders)) {
		if (!shiftId || withoutPlace.has(id)) continue;
		picks.set(shiftId, (picks.get(shiftId) ?? 0) + 1);
	}
	return picks;
}

/**
 * The holders whose shift is gone or full by now. Like in the checkout, the first ones in the cart get
 * the places that are left.
 */
export function holdersWithoutPlace(
	{ lines }: Cart,
	shifts: ShiftsByRequirement,
): ReadonlySet<string> {
	const without = new Set<string>();
	const taken = new Map<string, number>();
	for (const { product, holders } of lines) {
		const teams = shiftsFor(product, shifts);
		if (!teams) continue;
		for (const { id, shiftId } of holders) {
			if (!shiftId) continue;
			const before = taken.get(shiftId) ?? 0;
			const freePlaces = findShift(teams, shiftId)?.shift.freePlaces ?? 0;
			if (before >= freePlaces) without.add(id);
			else taken.set(shiftId, before + 1);
		}
	}
	return without;
}
