import { describe, expect, it } from "vitest";
import { cartOf, SERVER_TIME, SHUTTLE, TICKET } from "../fixtures";
import type { Cart, ShopProduct } from "../types";
import { lineProblems, summarize } from "./pricing";

const PRODUCTS = [TICKET, SHUTTLE];

function tickets(count: number) {
	return { product: TICKET, shiftIds: Array<string>(count).fill("") };
}

function seats(count: number) {
	return { product: SHUTTLE, shiftIds: Array<string>(count).fill("") };
}

function sum(cart: Cart, products: ShopProduct[] = PRODUCTS) {
	return summarize(cart, products, SERVER_TIME);
}

describe("summarize", () => {
	it("charges the cheaper price while there's enough at it", () => {
		expect(sum(cartOf(tickets(2)))?.totalCents).toBe(16_000);
	});

	it("splits a cart that crosses a price: the first holders pay less", () => {
		const summary = sum(cartOf(tickets(3)));

		expect(
			summary?.lines.map(({ priceCents, holders }) => [
				priceCents,
				holders.map(({ id }) => id),
			]),
		).toEqual([
			[8000, ["1", "2"]],
			[10_000, ["3"]],
		]);
		expect(summary?.totalCents).toBe(26_000);
	});

	it("takes the prices from the list, not from when a ticket came into the cart", () => {
		const dearer = {
			...TICKET,
			prices: [{ priceCents: 10_000, available: null }],
		};
		expect(sum(cartOf(tickets(2)), [dearer])?.totalCents).toBe(20_000);
	});

	it("shows the VAT of each rate, from the rate's sum", () => {
		expect(sum(cartOf(tickets(3), seats(2)))).toMatchObject({
			totalCents: 28_000,
			vat: [
				{ rateBp: 700, vatCents: 1701 },
				{ rateBp: 1900, vatCents: 319 },
			],
		});
	});

	it("has no total while a line can't be ordered", () => {
		expect(sum(cartOf(tickets(1), seats(1)), [SHUTTLE])).toBeNull();
	});
});

describe("lineProblems", () => {
	function problem(product: Partial<ShopProduct> | null, count = 3) {
		const listed = product ? [{ ...TICKET, ...product }] : [];
		return lineProblems(cartOf(tickets(count)), listed, SERVER_TIME).get(
			TICKET.id,
		);
	}

	it("finds none in a line that fits", () => {
		expect(problem({})).toBeUndefined();
	});

	it.each([
		["left the shop", null, { kind: "not_on_sale" }],
		[
			"is over",
			{ saleEndsAt: "2027-02-01T12:00:00Z" },
			{ kind: "not_on_sale" },
		],
		[
			"starts later",
			{ saleStartsAt: "2027-02-01T12:00:01Z" },
			{ kind: "not_on_sale" },
		],
		["is sold out", { prices: [] }, { kind: "too_many", max: 0 }],
		[
			"has fewer left",
			{ prices: [{ priceCents: 8000, available: 2 }] },
			{ kind: "too_many", max: 2 },
		],
		["allows fewer", { maxPerOrder: 1 }, { kind: "too_many", max: 1 }],
	])("names a product that %s", (_, product, expected) => {
		expect(problem(product)).toEqual(expected);
	});
});
