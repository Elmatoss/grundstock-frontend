import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./site", () => ({ site: { cfBeaconToken: "beacon-token" } }));

describe("analyticsScripts", () => {
	let analyticsScripts: typeof import("./analytics").analyticsScripts;

	beforeEach(async () => {
		vi.resetModules();
		({ analyticsScripts } = await import("./analytics"));
	});
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("counts visits, except where a token is in the address", () => {
		expect(analyticsScripts(false)).toHaveLength(1);
		expect(analyticsScripts(false)[0]["data-cf-beacon"]).toContain(
			"beacon-token",
		);
		expect(analyticsScripts(true)).toEqual([]);
	});

	it("stays away for the rest of the visit once a token was in the address", () => {
		analyticsScripts(true);

		expect(analyticsScripts(false)).toEqual([]);
	});

	it("keeps nothing in mind on the Worker, which serves everyone", () => {
		vi.stubGlobal("document", undefined);
		analyticsScripts(true);

		expect(analyticsScripts(false)).toHaveLength(1);
	});
});
