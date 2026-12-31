import type { ProductSales } from "../api/sales";
import { addDays, countDays } from "./berlinTime";

/** What a product sold on a day, without what was refunded since, which is next to it. */
type DayProduct = Pick<ProductSales, "id" | "name" | "sold" | "refunded">;

export interface SalesDay {
	/** The day in Berlin. */
	date: string;
	revenueCents: number;
	refundedCents: number;
	/** In the shop's order; none on a day without a sale. */
	products: DayProduct[];
}

/**
 * An edition's sales by day, the newest first: every day from the first sale to `until`, or to the last
 * sale if that's later. The API leaves out the days without one.
 */
export function salesDays(
	products: readonly ProductSales[],
	until: string,
): SalesDay[] {
	const byDate = new Map<string, SalesDay>();
	for (const { id, name, days } of products) {
		for (const { date, sold, revenueCents, refunded, refundedCents } of days) {
			const day = byDate.get(date) ?? emptyDay(date);
			day.revenueCents += revenueCents;
			day.refundedCents += refundedCents;
			day.products.push({ id, name, sold, refunded });
			byDate.set(date, day);
		}
	}
	const dates = [...byDate.keys()].sort();
	const first = dates.at(0);
	const lastSale = dates.at(-1);
	if (!first || !lastSale) return [];
	const last = lastSale > until ? lastSale : until;
	return Array.from({ length: countDays(first, last) }, (_, index) => {
		const date = addDays(last, -index);
		return byDate.get(date) ?? emptyDay(date);
	});
}

function emptyDay(date: string): SalesDay {
	return { date, revenueCents: 0, refundedCents: 0, products: [] };
}
