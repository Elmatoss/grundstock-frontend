import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./site", () => ({ site: { cfBeaconToken: "beacon-token" } }));

const HOME = ["__root__", "/"];
const ORDER = ["__root__", "/bestellung"];

describe("analyticsScripts", () => {
	let analyticsScripts: typeof import("./analytics").analyticsScripts;

	beforeEach(async () => {
		vi.resetModules();
		({ analyticsScripts } = await import("./analytics"));
	});
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("counts visits, except the order page's", () => {
		expect(analyticsScripts(HOME)).toHaveLength(1);
		expect(analyticsScripts(HOME)[0]["data-cf-beacon"]).toContain(
			"beacon-token",
		);
		expect(analyticsScripts(ORDER)).toEqual([]);
	});

	it("stays away for the rest of the visit once the order was shown", () => {
		analyticsScripts(ORDER);

		expect(analyticsScripts(HOME)).toEqual([]);
	});

	it("keeps nothing in mind on the Worker, which serves everyone", () => {
		vi.stubGlobal("document", undefined);
		analyticsScripts(ORDER);

		expect(analyticsScripts(HOME)).toHaveLength(1);
	});
});
