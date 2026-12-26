import { describe, expect, it } from "vitest";
import { OPEN_ORDER } from "../testing";
import { isPayable, readPaidAt, soldOutParts } from "./orderPayment";

describe("an order", () => {
	it.each([
		["reserved", true],
		["awaiting_payment", true],
		["expired", true],
		["paid", false],
		["cancelled", false],
		["refunded", false],
	] as const)("that is %s can be paid: %s", (status, payable) => {
		expect(isPayable({ status })).toBe(payable);
	});
});

describe("when the money came in", () => {
	// 12:50:30 in Berlin
	const order = { createdAt: "2027-02-01T11:50:30.000Z" };

	it("is the API's now when left empty", () => {
		expect(readPaidAt("", order)).toEqual({ paidAt: undefined });
	});

	it("is read on Berlin's clocks, in winter and in summer", () => {
		expect(readPaidAt("2027-02-03T09:15", order)).toEqual({
			paidAt: "2027-02-03T08:15:00.000Z",
		});
		expect(readPaidAt("2027-07-03T09:15", order)).toEqual({
			paidAt: "2027-07-03T07:15:00.000Z",
		});
	});

	it("can't be an hour that the clock change skips", () => {
		expect(readPaidAt("2027-03-28T02:30", order)).toEqual({
			problem: "skipped",
		});
	});

	it("can't be before the order, whose own minute still counts", () => {
		expect(readPaidAt("2027-02-01T12:49", order)).toEqual({
			problem: "before_order",
		});
		expect(readPaidAt("2027-02-01T12:50", order)).toEqual({
			paidAt: "2027-02-01T11:50:00.000Z",
		});
	});

	it("may be in the future as far as this device knows", () => {
		expect(readPaidAt("2029-01-01T00:00", order)).toEqual({
			paidAt: "2028-12-31T23:00:00.000Z",
		});
	});
});

describe("what's sold out", () => {
	const named = (...paths: string[]) =>
		soldOutParts(
			paths.map((path) => ({ path, expected: "" })),
			OPEN_ORDER,
		).map(({ line, holder }) => [line.productName.de, holder?.firstName]);

	it("is named by its place in the order", () => {
		expect(named("lines[1]", "lines[0].holders[0].shiftId")).toEqual([
			["Tagesticket", undefined],
			["Festivalticket", "Hanno"],
		]);
	});

	it("leaves out a place the order doesn't have", () => {
		expect(named("lines[7]", "paidAt", "")).toEqual([]);
	});
});
