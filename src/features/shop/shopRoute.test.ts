import { beforeEach, describe, expect, it, vi } from "vitest";

const { site } = vi.hoisted(() => ({
	site: { baseUrl: "https://example.org", hasShop: false },
}));
vi.mock("#/lib/site", () => ({ site }));

const { Route } = await import("#/routes/tickets");

/** What opening the page throws: a redirect, or nothing when the shop shows. */
function openRoute() {
	const beforeLoad = Route.options.beforeLoad as unknown as () => void;
	try {
		beforeLoad();
		return null;
	} catch (thrown) {
		return (thrown as { options: Record<string, unknown> }).options;
	}
}

describe("the tickets route", () => {
	beforeEach(() => {
		site.hasShop = false;
	});

	it("shows the shop once it's there", () => {
		site.hasShop = true;
		expect(openRoute()).toBeNull();
	});

	it("leads to the homepage's tickets section without it", () => {
		expect(openRoute()).toMatchObject({ to: "/", hash: "tickets" });
	});
});
