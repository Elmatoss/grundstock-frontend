import { describe, expect, it } from "vitest";
import { limitsTooLow } from "./productLimits";

const prices = (...quantities: (number | null)[]) =>
	quantities.map((quantity, index) => ({ priceCents: index + 1, quantity }));

/** 500 tickets in all, 120 of them gone. */
const current = {
	capacity: 500,
	prices: prices(150, null),
	sold: 117,
	held: 3,
};

describe("limitsTooLow", () => {
	it.each([
		["the capacity", 100, prices(150, null), ["capacity"]],
		["the tiers", 500, prices(50, 60), ["prices"]],
		["the tiers without a capacity", null, prices(50, 60), ["prices"]],
		["both", 100, prices(50, 60), ["capacity", "prices"]],
	])("names %s", (_what, capacity, tiers, limits) => {
		expect(limitsTooLow({ capacity, prices: tiers }, current)).toEqual(limits);
	});

	it("leaves out a limit that was too low already", () => {
		// A late payment took it past its tiers' 100
		const past = { ...current, prices: prices(100) };
		expect(limitsTooLow({ capacity: 90, prices: prices(100) }, past)).toEqual([
			"capacity",
		]);
	});

	it("names the lowest when a ticket was sold in between", () => {
		expect(
			limitsTooLow({ capacity: 120, prices: prices(150, null) }, current),
		).toEqual(["capacity"]);
	});
});
