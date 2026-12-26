import { describe, expect, it } from "vitest";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { readEuros, toEuroField } from "./euros";

describe("readEuros", () => {
	it.each([
		["80", 8000],
		["80,50", 8050],
		["80.50", 8050],
		["80,5", 8050],
		["0,05", 5],
		["0", 0],
		[" 80,00 ", 8000],
		// As floats these are a cent off
		["19,99", 1999],
		["1.15", 115],
		["9999.99", 999_999],
	])("reads %j as %i cents", (typed, cents) => {
		expect(readEuros(typed)).toBe(cents);
	});

	it.each([
		"",
		" ",
		"1.000",
		"1,000",
		"1.000,50",
		"80,",
		",50",
		"80,505",
		"-80",
		"8e1",
		"80 €",
		"achtzig",
	])("doesn't guess what %j means", (typed) => {
		expect(readEuros(typed)).toBeNull();
	});
});

describe("toEuroField", () => {
	it.each([
		["de", "80,05"],
		["en", "80.05"],
	] as const)("writes what readEuros reads, in %s", (locale, typed) => {
		overwriteGetLocale(() => locale);
		expect(toEuroField(8005)).toBe(typed);
		expect(readEuros(typed)).toBe(8005);
	});
});
