import { afterEach, describe, expect, it, vi } from "vitest";

describe("site.hasShop", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.resetModules();
	});

	it.each([
		["production", false],
		["staging", true],
		["development", true],
		["anything-else", false],
	])("in mode %s: %s", async (mode, isOpen) => {
		vi.stubEnv("MODE", mode);
		vi.resetModules();
		const { site } = await import("./site");
		expect(site.hasShop).toBe(isOpen);
	});
});
