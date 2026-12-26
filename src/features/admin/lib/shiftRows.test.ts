import { describe, expect, it } from "vitest";
import {
	addRows,
	checkRows,
	countPattern,
	patternRows,
	refusedRows,
	type ShiftPattern,
} from "./shiftRows";
import { readShift, typedShift } from "./shiftTimes";

const PATTERN: ShiftPattern = {
	firstDay: "2027-08-12",
	lastDay: "2027-08-13",
	from: "18:00",
	hours: 4,
	perDay: 2,
};

const row = (id: number, from = "18:00", to = "22:00") => ({
	id,
	date: "2027-08-12",
	from,
	to,
});
const EVENING = {
	startsAt: "2027-08-12T16:00:00Z",
	endsAt: "2027-08-12T20:00:00Z",
};

describe("patternRows", () => {
	it("puts shifts one after the other on each day, over midnight too", () => {
		expect(countPattern(PATTERN)).toBe(4);
		expect(patternRows(PATTERN)).toEqual([
			{ date: "2027-08-12", from: "18:00", to: "22:00" },
			{ date: "2027-08-12", from: "22:00", to: "02:00" },
			{ date: "2027-08-13", from: "18:00", to: "22:00" },
			{ date: "2027-08-13", from: "22:00", to: "02:00" },
		]);
	});

	it("starts a shift on the next day when the one before it runs that far", () => {
		const night = { ...PATTERN, lastDay: PATTERN.firstDay, from: "20:00" };
		expect(patternRows({ ...night, perDay: 3 }).at(2)).toEqual({
			date: "2027-08-13",
			from: "04:00",
			to: "08:00",
		});
	});

	it("takes parts of an hour", () => {
		const short = { ...PATTERN, lastDay: PATTERN.firstDay, hours: 1.25 };
		expect(patternRows(short).at(1)).toEqual({
			date: "2027-08-12",
			from: "19:15",
			to: "20:30",
		});
	});
});

describe("countPattern", () => {
	it.each([
		["the days are the wrong way round", { lastDay: "2027-08-11" }],
		["a day is missing", { firstDay: "" }],
		["the start is missing", { from: "" }],
		["the length is missing", { hours: 0 }],
		["the length rounds to no minute at all", { hours: 0.001 }],
		["a shift is longer than a day", { hours: 25 }],
		["there are none per day", { perDay: 0 }],
		["the number per day is broken", { perDay: 1.5 }],
	])("is 0 when %s", (_, change) => {
		expect(countPattern({ ...PATTERN, ...change })).toBe(0);
	});
});

describe("addRows", () => {
	it("sorts by start and gives each row an id of its own", () => {
		const rows = addRows([row(7)], [row(0, "08:00", "12:00"), row(0, "23:00")]);
		expect(rows.map(({ from }) => from)).toEqual(["08:00", "18:00", "23:00"]);
		expect(new Set(rows.map(({ id }) => id)).size).toBe(3);
	});
});

describe("checkRows", () => {
	it("leaves out what exists already and what's in the list twice", () => {
		const { sendable, notes } = checkRows(
			[row(1), row(2, "22:00", "02:00"), row(3, "22:00", "02:00")],
			[EVENING],
		);
		expect(sendable).toEqual([
			{
				id: 2,
				startsAt: "2027-08-12T20:00:00.000Z",
				endsAt: "2027-08-13T00:00:00.000Z",
			},
		]);
		expect([...notes]).toEqual([
			[1, { reason: "exists" }],
			[3, { reason: "double" }],
		]);
	});

	it("says which field is missing or skipped by the clock change", () => {
		const skipped = { id: 2, date: "2027-03-28", from: "01:00", to: "02:30" };
		const { sendable, notes } = checkRows([row(1, ""), skipped], []);
		expect(sendable).toEqual([]);
		expect([...notes]).toEqual([
			[1, { field: "from", reason: "missing" }],
			[2, { field: "to", reason: "skipped" }],
		]);
	});
});

describe("refusedRows", () => {
	it("counts the rows that were sent, not the ones in the list", () => {
		const sent = [
			{ id: 4, ...EVENING },
			{ id: 9, ...EVENING },
		];
		const errors = [
			{ path: "times[1].endsAt" },
			{ path: "times[0]" },
			{ path: "times[7].startsAt" },
			{ path: "capacity" },
		];
		expect([...refusedRows(errors, sent)]).toEqual([
			[9, "to"],
			[4, "from"],
		]);
	});
});

describe("readShift", () => {
	it("ends on the next day at or before the start", () => {
		expect(readShift(row(1, "22:00", "02:00"))).toEqual({
			startsAt: "2027-08-12T20:00:00.000Z",
			endsAt: "2027-08-13T00:00:00.000Z",
		});
		expect(readShift(row(1, "18:00", "18:00"))).toEqual({
			startsAt: "2027-08-12T16:00:00.000Z",
			endsAt: "2027-08-13T16:00:00.000Z",
		});
	});

	it("keeps the clock times across the clock change", () => {
		const night = { date: "2027-10-30", from: "22:00", to: "06:00" };
		// Nine hours, as the night has one more
		expect(readShift(night)).toEqual({
			startsAt: "2027-10-30T20:00:00.000Z",
			endsAt: "2027-10-31T05:00:00.000Z",
		});
	});

	it("takes no year that can only be a slip", () => {
		for (const date of ["0027-08-12", "12027-08-12"]) {
			expect(readShift({ ...row(1), date })).toEqual({
				field: "date",
				reason: "out_of_range",
			});
		}
	});

	it("leaves the end alone when only the start is changed", () => {
		// The second 02:30 of that night
		const night = {
			startsAt: "2027-10-30T20:00:00.000Z",
			endsAt: "2027-10-31T01:30:00.000Z",
		};
		const typed = { ...typedShift(night), from: "23:00" };
		expect(readShift(typed, night)).toEqual({
			startsAt: "2027-10-30T21:00:00.000Z",
			endsAt: night.endsAt,
		});
	});

	it("reads back what typedShift() shows", () => {
		const night = {
			startsAt: "2027-08-12T20:00:00.000Z",
			endsAt: "2027-08-13T00:00:00.000Z",
		};
		expect(typedShift(night)).toEqual({
			date: "2027-08-12",
			from: "22:00",
			to: "02:00",
		});
		expect(readShift(typedShift(night))).toEqual(night);
	});
});
