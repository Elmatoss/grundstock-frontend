import { describe, expect, it } from "vitest";
import { SLUG_PATTERN, slugOf } from "./slug";

describe("slugOf", () => {
	it.each([
		["Küche", "kueche"],
		["Auf- und Abbau", "auf-und-abbau"],
		["  Straßen & Wege! ", "strassen-wege"],
		["Café", "cafe"],
		["!!!", ""],
	])("makes %j into %j", (name, slug) => {
		expect(slugOf(name)).toBe(slug);
	});

	it("stays within the API's rule when a long name is cut at a gap", () => {
		const slug = slugOf(`${"a".repeat(49)} bar`);
		expect(slug).toBe("a".repeat(49));
		expect(slug).toMatch(new RegExp(`^${SLUG_PATTERN}$`));
	});
});
