import { beforeEach, describe, expect, it } from "vitest";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { ARTIST_TICKET, EDITION, FESTIVAL_TICKET, SHUTTLE } from "../testing";
import {
	type ProductInput,
	readProduct,
	type TierInput,
	typedProduct,
	vatRateOf,
} from "./productForm";

beforeEach(() => overwriteGetLocale(() => "de"));

const tiers = (...typed: [price: string, quantity: string][]): TierInput[] =>
	typed.map(([price, quantity], id) => ({ id, price, quantity }));

/** What's wrong with the festival ticket once this is typed. */
function problemsOf(typed: Partial<ProductInput>, before = FESTIVAL_TICKET) {
	const input = { ...typedProduct(before, []), ...typed };
	return Object.fromEntries(readProduct(input, EDITION, before).problems);
}

describe("a product in the form", () => {
	it.each([
		FESTIVAL_TICKET,
		SHUTTLE,
		ARTIST_TICKET,
	])("goes back as it came: $name.de", (product) => {
		const { id, editionId, sold, held, ...body } = product;
		const read = readProduct(typedProduct(product, []), EDITION, product);
		expect(read.body).toEqual(body);
	});

	it("keeps instants that the fields can't show", () => {
		const product = {
			...FESTIVAL_TICKET,
			saleStartsAt: "2026-10-25T01:30:12.000Z",
		};
		const { body } = readProduct(typedProduct(product, []), EDITION, product);
		expect(body?.saleStartsAt).toBe(product.saleStartsAt);
	});

	it("comes after the others when it's new", () => {
		expect(typedProduct(null, [FESTIVAL_TICKET, SHUTTLE]).position).toBe("3");
		expect(typedProduct(null, []).position).toBe("1");
		const last = { ...SHUTTLE, position: 1000 };
		expect(typedProduct(null, [last]).position).toBe("1000");
	});

	it("has its kind's usual VAT rate until one is picked", () => {
		const input = typedProduct(null, []);
		expect(vatRateOf(input)).toBe(700);
		expect(vatRateOf({ ...input, kind: "shuttle" })).toBe(1900);
		expect(vatRateOf({ ...input, kind: "shuttle", vatRateBp: 700 })).toBe(700);
	});

	it("takes no shift as a shuttle", () => {
		const input = {
			...typedProduct(FESTIVAL_TICKET, []),
			kind: "shuttle" as const,
		};
		expect(
			readProduct(input, EDITION, FESTIVAL_TICKET).body?.shiftRequirement,
		).toBe("none");
	});
});

describe("the sale window", () => {
	it("is read on Berlin's clocks, in winter and in summer", () => {
		const { body } = readProduct(
			{
				...typedProduct(FESTIVAL_TICKET, []),
				saleStart: "2027-02-01T12:00",
				saleEnd: "2027-08-15T18:00",
			},
			EDITION,
			FESTIVAL_TICKET,
		);
		expect(body?.saleStartsAt).toBe("2027-02-01T11:00:00.000Z");
		// The very end of the festival
		expect(body?.saleEndsAt).toBe(EDITION.endsAt);
	});

	it.each([
		["2027-08-15T18:01", "after_edition"],
		["2026-12-01T00:00", "end_before_start"],
		["2027-03-28T02:30", "skipped"],
	])("can't end at %s", (saleEnd, problem) => {
		expect(problemsOf({ saleEnd })).toEqual({ saleEndsAt: problem });
	});

	it("is missing where it's empty", () => {
		expect(problemsOf({ saleStart: "", saleEnd: "" })).toEqual({
			saleStartsAt: "missing",
			saleEndsAt: "missing",
		});
	});

	it("can't start when the clocks skip it", () => {
		expect(problemsOf({ saleStart: "2027-03-28T02:30" })).toEqual({
			saleStartsAt: "skipped",
		});
	});

	it("is wrong as it is once the festival ends earlier", () => {
		const { body, problems } = readProduct(
			typedProduct(FESTIVAL_TICKET, []),
			{ endsAt: "2027-08-12T11:00:00.000Z" },
			FESTIVAL_TICKET,
		);
		expect(body).toBeNull();
		expect(problems.get("saleEndsAt")).toBe("after_edition");
	});
});

describe("the tiers", () => {
	it("have to get dearer", () => {
		expect(
			problemsOf({
				tiers: tiers(["80", "10"], ["80,00", "10"], ["79.99", ""]),
			}),
		).toEqual({
			"prices[1].priceCents": "not_dearer",
			"prices[2].priceCents": "not_dearer",
		});
	});

	it("name each price that can't be read", () => {
		expect(
			problemsOf({ tiers: tiers(["1.000", "10"], ["", "10"], ["80", ""]) }),
		).toEqual({
			"prices[0].priceCents": "price_unreadable",
			"prices[1].priceCents": "price_unreadable",
		});
	});

	it("cost at most what the API takes", () => {
		expect(problemsOf({ tiers: tiers(["10000", ""]) })).toEqual({});
		expect(problemsOf({ tiers: tiers(["10000,01", ""]) })).toEqual({
			"prices[0].priceCents": "price_too_high",
		});
	});

	it("are only free when the product is hidden", () => {
		const free = { tiers: tiers(["0", ""]) };
		expect(problemsOf(free)).toEqual({
			"prices[0].priceCents": "free_but_listed",
		});
		expect(problemsOf({ ...free, hidden: true })).toEqual({});
	});
});
