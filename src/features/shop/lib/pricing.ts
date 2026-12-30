import type { Cart, CartHolder, ShopPrice, ShopProduct } from "../types";
import { type SaleStatus, saleStatus } from "./sale";

/** Why a line can't be ordered as it is. */
export type LineProblem =
	| { kind: "not_on_sale" }
	/** `max`: what's left, or what one order may hold. */
	| { kind: "too_many"; max: number };

/** Holders of one product at one price: what becomes an order line. */
export interface SummaryLine {
	product: ShopProduct;
	priceCents: number;
	holders: CartHolder[];
}

export interface VatShare {
	rateBp: number;
	vatCents: number;
}

export interface Summary {
	lines: SummaryLine[];
	totalCents: number;
	vat: VatShare[];
}

/** Infinity: no limit. */
export function countLeft(prices: readonly ShopPrice[]) {
	return prices.reduce(
		(sum, { available }) => sum + (available ?? Number.POSITIVE_INFINITY),
		0,
	);
}

export function lineProblem(
	product: ShopProduct,
	status: SaleStatus,
	quantity: number,
): LineProblem | null {
	if (status === "upcoming" || status === "over") {
		return { kind: "not_on_sale" };
	}
	const max = Math.min(product.maxPerOrder, countLeft(product.prices));
	return quantity > max ? { kind: "too_many", max } : null;
}

/** Every line of the cart that can't be ordered, by its product's id. */
export function lineProblems(
	{ lines }: Cart,
	products: readonly ShopProduct[],
	serverTime: number,
) {
	return new Map(
		lines.flatMap(({ product: { id }, holders }) => {
			const product = products.find((listed) => listed.id === id);
			const problem: LineProblem | null = product
				? lineProblem(product, saleStatus(product, serverTime), holders.length)
				: { kind: "not_on_sale" };
			return problem ? [[id, problem] as const] : [];
		}),
	);
}

/** As the checkout splits them: the first holders at the cheaper price (D45). */
function splitHolders(product: ShopProduct, holders: readonly CartHolder[]) {
	const lines: SummaryLine[] = [];
	let next = 0;
	for (const { priceCents, available } of product.prices) {
		const share = holders.slice(next, next + (available ?? holders.length));
		if (share.length === 0) break;
		lines.push({ product, priceCents, holders: share });
		next += share.length;
	}
	return lines;
}

/** The VAT that a gross amount includes. */
export function vatOf(grossCents: number, rateBp: number) {
	return Math.round((grossCents * rateBp) / (10_000 + rateBp));
}

/** Included in the prices, and taken from a rate's sum, not per ticket. */
function vatShares(lines: readonly SummaryLine[]): VatShare[] {
	const grossByRate = new Map<number, number>();
	for (const { product, priceCents, holders } of lines) {
		const gross = grossByRate.get(product.vatRateBp) ?? 0;
		grossByRate.set(product.vatRateBp, gross + priceCents * holders.length);
	}
	return [...grossByRate]
		.sort(([a], [b]) => a - b)
		.map(([rateBp, gross]) => ({ rateBp, vatCents: vatOf(gross, rateBp) }));
}

/** What the cart costs, or null while a line can't be ordered. */
export function summarize(
	cart: Cart,
	products: readonly ShopProduct[],
	serverTime: number,
): Summary | null {
	if (lineProblems(cart, products, serverTime).size > 0) return null;
	const lines = cart.lines.flatMap(({ product: { id }, holders }) => {
		const product = products.find((listed) => listed.id === id);
		return product ? splitHolders(product, holders) : [];
	});
	return {
		lines,
		totalCents: lines.reduce(
			(sum, { priceCents, holders }) => sum + priceCents * holders.length,
			0,
		),
		vat: vatShares(lines),
	};
}
