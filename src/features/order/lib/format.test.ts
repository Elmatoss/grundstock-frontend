import { describe, expect, it } from "vitest";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { formatCents, formatDay, formatTime, formatTimeLeft } from "./format";

describe("order formats", () => {
	it("writes money and the festival's time in the page's language", () => {
		overwriteGetLocale(() => "de");
		expect(formatCents(123450)).toBe("1.234,50\u00a0€");
		expect(formatTime("2026-12-01T12:30:00.000Z")).toBe("13:30");
		expect(formatDay("2027-01-05")).toBe("5. Januar 2027");

		overwriteGetLocale(() => "en");
		expect(formatCents(123450)).toBe("€1,234.50");
		expect(formatTime("2027-07-01T12:30:00.000Z")).toBe("14:30");
		expect(formatDay("2027-07-01")).toBe("1 July 2027");
	});

	it("counts down in minutes and seconds, and not below zero", () => {
		expect(formatTimeLeft(1_745_900)).toBe("29:05");
		expect(formatTimeLeft(59_999)).toBe("0:59");
		expect(formatTimeLeft(-1)).toBe("0:00");
	});
});
