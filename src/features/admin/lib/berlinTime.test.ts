import { afterEach, describe, expect, it } from "vitest";
import { addDays, countDays, fromBerlin, toBerlin } from "./berlinTime";

const deviceZone = process.env.TZ;

function moveDeviceTo(zone: string) {
	process.env.TZ = zone;
}

afterEach(() => {
	if (deviceZone === undefined) delete process.env.TZ;
	else process.env.TZ = deviceZone;
});

describe("fromBerlin", () => {
	it.each([
		["America/Los_Angeles", 420],
		["Asia/Tokyo", -540],
		["Europe/Berlin", -120],
		["UTC", 0],
	])("means Berlin's clocks on a device in %s", (zone, offset) => {
		moveDeviceTo(zone);
		// The device really is there
		expect(new Date("2027-08-12T12:00:00Z").getTimezoneOffset()).toBe(offset);

		expect(fromBerlin({ date: "2027-08-12", time: "00:30" })).toBe(
			"2027-08-11T22:30:00.000Z",
		);
		expect(fromBerlin({ date: "2027-01-12", time: "00:30" })).toBe(
			"2027-01-11T23:30:00.000Z",
		);
		expect(toBerlin("2027-08-11T22:30:00.000Z")).toEqual({
			date: "2027-08-12",
			time: "00:30",
		});
	});

	it("has no instant for an hour that the clock change skips", () => {
		expect(fromBerlin({ date: "2027-03-28", time: "01:59" })).toBe(
			"2027-03-28T00:59:00.000Z",
		);
		expect(fromBerlin({ date: "2027-03-28", time: "02:00" })).toBeNull();
		expect(fromBerlin({ date: "2027-03-28", time: "02:59" })).toBeNull();
		expect(fromBerlin({ date: "2027-03-28", time: "03:00" })).toBe(
			"2027-03-28T01:00:00.000Z",
		);
	});

	it("takes the first of an hour that the clock change repeats", () => {
		expect(fromBerlin({ date: "2027-10-31", time: "02:30" })).toBe(
			"2027-10-31T00:30:00.000Z",
		);
		expect(fromBerlin({ date: "2027-10-31", time: "03:00" })).toBe(
			"2027-10-31T02:00:00.000Z",
		);
	});

	it("has none for what isn't a time", () => {
		expect(fromBerlin({ date: "", time: "18:00" })).toBeNull();
		expect(fromBerlin({ date: "2027-08-12", time: "" })).toBeNull();
	});
});

describe("calendar days", () => {
	it("aren't moved by the clock change or the device", () => {
		moveDeviceTo("America/Los_Angeles");
		expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
		expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
		expect(countDays("2027-03-27", "2027-03-29")).toBe(3);
		expect(countDays("2027-08-12", "2027-08-12")).toBe(1);
		expect(countDays("2027-08-12", "2027-08-10")).toBeLessThan(1);
	});
});
