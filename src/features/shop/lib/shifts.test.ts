import { describe, expect, it } from "vitest";
import {
	BAR_SHIFT,
	cartOf,
	SHUTTLE,
	shiftsWith,
	TICKET,
	TOILET_SHIFT,
} from "../fixtures";
import { countPicks, holdersWithoutPlace, requirementsOf } from "./shifts";

describe("requirementsOf", () => {
	it("names each requirement once, and none for a product without shifts", () => {
		const day = { ...TICKET, id: "day" };
		const crew = {
			...TICKET,
			id: "crew",
			shiftRequirement: "mittelgschaftler" as const,
		};
		const cart = cartOf(
			{ product: TICKET, shiftIds: [""] },
			{ product: day, shiftIds: [""] },
			{ product: SHUTTLE, shiftIds: [""] },
		);
		expect(requirementsOf(cart)).toEqual(["standard"]);
		expect(requirementsOf(cartOf({ product: crew, shiftIds: [""] }))).toEqual([
			"mittelgschaftler",
		]);
	});
});

describe("holdersWithoutPlace", () => {
	const cart = cartOf({
		product: TICKET,
		shiftIds: [BAR_SHIFT, BAR_SHIFT, TOILET_SHIFT, ""],
	});

	it("is empty while every pick has its place", () => {
		expect([...holdersWithoutPlace(cart, { standard: shiftsWith(2) })]).toEqual(
			[],
		);
	});

	it("names the later of two holders when one place is left", () => {
		expect([...holdersWithoutPlace(cart, { standard: shiftsWith(1) })]).toEqual(
			["2"],
		);
	});

	it("leaves the place to the one who has it", () => {
		const without = holdersWithoutPlace(cart, { standard: shiftsWith(1) });
		expect(countPicks(cart, without).get(BAR_SHIFT)).toBe(1);
	});

	it("names everyone whose shift is gone from the list", () => {
		expect([...holdersWithoutPlace(cart, { standard: [] })]).toEqual([
			"1",
			"2",
			"3",
		]);
	});

	it("waits for the shifts to load", () => {
		expect(holdersWithoutPlace(cart, {}).size).toBe(0);
	});
});
