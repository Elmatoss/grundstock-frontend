import { afterEach, describe, expect, it } from "vitest";
import type { ProductSales } from "../api/sales";
import { ARTIST_SALES, FESTIVAL_SALES } from "../testing";
import { salesDays } from "./salesDays";

const deviceZone = process.env.TZ;
afterEach(() => {
	if (deviceZone === undefined) delete process.env.TZ;
	else process.env.TZ = deviceZone;
});

const soldOn = (date: string): ProductSales["days"][number] => ({
	date,
	sold: 1,
	revenueCents: 8000,
	refunded: 0,
	refundedCents: 0,
});
const product = (...dates: string[]): ProductSales => ({
	...FESTIVAL_SALES,
	days: dates.map(soldOn),
});
const datesOf = (products: ProductSales[], until: string) =>
	salesDays(products, until).map(({ date }) => date);

describe("salesDays", () => {
	it("has every day from the first sale on, the newest first", () => {
		const days = salesDays([FESTIVAL_SALES], "2027-02-01");
		expect(days.map(({ date, revenueCents }) => [date, revenueCents])).toEqual([
			["2027-02-01", 0],
			["2027-01-31", 0],
			["2027-01-30", 160_000],
			["2027-01-29", 0],
			["2027-01-28", 800_000],
		]);
		expect(days[1]).toEqual({
			date: "2027-01-31",
			revenueCents: 0,
			refundedCents: 0,
			products: [],
		});
	});

	it("adds up the products of a day and keeps their numbers apart", () => {
		const artist = { ...ARTIST_SALES, days: [soldOn("2027-01-30")] };
		const [day] = salesDays([FESTIVAL_SALES, artist], "2027-01-30");
		expect(day).toEqual({
			date: "2027-01-30",
			revenueCents: 168_000,
			refundedCents: 16_000,
			products: [
				{
					id: FESTIVAL_SALES.id,
					name: FESTIVAL_SALES.name,
					sold: 20,
					refunded: 2,
				},
				{ id: ARTIST_SALES.id, name: ARTIST_SALES.name, sold: 1, refunded: 0 },
			],
		});
	});

	it("starts with the earliest day, whichever product it's of", () => {
		expect(
			datesOf([product("2027-01-03"), product("2027-01-02")], "2027-01-03"),
		).toEqual(["2027-01-03", "2027-01-02"]);
	});

	it("goes on to a sale after `until`", () => {
		expect(
			datesOf([product("2027-01-02", "2027-01-04")], "2027-01-02"),
		).toEqual(["2027-01-04", "2027-01-03", "2027-01-02"]);
	});

	it("is empty before the first sale", () => {
		expect(salesDays([ARTIST_SALES], "2027-02-01")).toEqual([]);
	});

	it.each([
		"America/Los_Angeles",
		"Asia/Tokyo",
		"Europe/Berlin",
	])("skips and repeats no day when the clocks change, on a device in %s", (zone) => {
		process.env.TZ = zone;
		expect(datesOf([product("2027-03-27")], "2027-03-29")).toEqual([
			"2027-03-29",
			"2027-03-28",
			"2027-03-27",
		]);
		expect(datesOf([product("2027-10-30")], "2027-11-01")).toEqual([
			"2027-11-01",
			"2027-10-31",
			"2027-10-30",
		]);
	});
});
