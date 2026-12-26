import { describe, expect, it } from "vitest";
import { EDITION, HIDDEN_EDITION, NOW, PAST_EDITION } from "../testing";
import { chooseEdition } from "./editions";

const EDITIONS = [HIDDEN_EDITION, PAST_EDITION, EDITION];

describe("chooseEdition", () => {
	it("takes the one the address names, hidden or over", () => {
		expect(chooseEdition(EDITIONS, 2028, NOW)).toBe(HIDDEN_EDITION);
		expect(chooseEdition(EDITIONS, 2026, NOW)).toBe(PAST_EDITION);
	});

	it("takes the next one that hasn't ended otherwise", () => {
		expect(chooseEdition(EDITIONS, undefined, NOW)).toBe(EDITION);
		expect(chooseEdition(EDITIONS, 1999, NOW)).toBe(EDITION);
		const afterwards = Date.parse("2027-09-01T00:00:00Z");
		expect(chooseEdition(EDITIONS, undefined, afterwards)).toBe(HIDDEN_EDITION);
	});

	it("takes the last one once all are over, and none without any", () => {
		const later = Date.parse("2030-01-01T00:00:00Z");
		expect(chooseEdition(EDITIONS, undefined, later)).toBe(HIDDEN_EDITION);
		expect(chooseEdition([], 2027, NOW)).toBeUndefined();
	});
});
