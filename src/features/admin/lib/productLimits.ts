import type { Schemas } from "#/lib/api/client";

export type ProductLimit = "capacity" | "prices";

type Limits = Pick<Schemas["ProductUpdateDto"], "capacity" | "prices">;

function limitsOf({ capacity, prices }: Limits) {
	return {
		capacity: capacity ?? Number.POSITIVE_INFINITY,
		prices: prices.reduce(
			(sum, { quantity }) => sum + (quantity ?? Number.POSITIVE_INFINITY),
			0,
		),
	};
}

/**
 * Which limits the API refused with CAPACITY_TOO_LOW: those below the tickets sold and held that also
 * lower what the product had. The lowest always is one, even if `current` misses the latest sale.
 */
export function limitsTooLow(
	sent: Limits,
	current: Limits & { sold: number; held: number },
): ProductLimit[] {
	const limits = limitsOf(sent);
	const lowest = Math.min(limits.capacity, limits.prices);
	const before = limitsOf(current);
	const bound = Math.min(
		before.capacity,
		before.prices,
		current.sold + current.held,
	);
	return (["capacity", "prices"] as const).filter(
		(limit) => limits[limit] === lowest || limits[limit] < bound,
	);
}
