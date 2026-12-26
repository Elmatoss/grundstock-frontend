import { describe, expect, it } from "vitest";
import { cartOf, SHUTTLE, TICKET } from "../fixtures";
import { marksOf, wasSignedIn } from "./refusal";

const cart = cartOf(
	{ product: SHUTTLE, shiftIds: [""] },
	{ product: TICKET, shiftIds: ["", ""] },
);

function marks(...paths: string[]) {
	return [
		...marksOf(
			paths.map((path) => ({ path, expected: "" })),
			cart,
		),
	];
}

describe("marksOf", () => {
	it.each([
		["email", "buyer.email"],
		["lines[1]", `line.${TICKET.id}`],
		["lines[1].productId", `line.${TICKET.id}`],
		["lines[1].holders", `line.${TICKET.id}`],
		["lines[0].holders[0].firstName", "holder.1.firstName"],
		["lines[1].holders[1].shiftId", "holder.3.shiftId"],
	])("shows %s at %s", (path, mark) => {
		expect(marks(path)).toEqual([mark]);
	});

	it("shows what's nowhere in the form only in the notice", () => {
		expect(marks("altcha", "lines", "lines[7]", "locale")).toEqual([]);
	});
});

describe("wasSignedIn", () => {
	const errors = (...paths: string[]) =>
		paths.map((path) => ({ path, expected: "undefined" }));

	it("takes all four of a guest's fields refused as one", () => {
		expect(
			wasSignedIn(errors("email", "firstName", "lastName", "locale")),
		).toBe(true);
	});

	it("leaves a guest who mistyped a guest", () => {
		expect(wasSignedIn(errors("email", "firstName", "lastName"))).toBe(false);
	});
});
