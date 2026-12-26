import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { site } = vi.hoisted(() => ({
	site: { hasShop: false, ticketUrl: null as string | null },
}));
vi.mock("#/lib/site", () => ({ site }));

async function load(hasShop: boolean, ticketUrl: string | null) {
	Object.assign(site, { hasShop, ticketUrl });
	vi.resetModules();
	return import("./TicketsLink");
}

describe("TicketsLink", () => {
	afterEach(cleanup);

	it("opens our shop in the same tab", async () => {
		const { HAS_TICKETS, TicketsLink } = await load(true, null);
		render(<TicketsLink>Tickets</TicketsLink>);
		const link = screen.getByRole("link");
		expect(HAS_TICKETS).toBe(true);
		expect(link.getAttribute("href")).toBe("/tickets");
		expect(link.getAttribute("target")).toBeNull();
	});

	it("opens a shop elsewhere in a tab of its own", async () => {
		const { HAS_TICKETS, TicketsLink } = await load(false, "https://a.example");
		render(<TicketsLink>Tickets</TicketsLink>);
		expect(HAS_TICKETS).toBe(true);
		expect(screen.getByRole("link").getAttribute("target")).toBe("_blank");
	});

	it("has nowhere to lead without either", async () => {
		expect((await load(false, null)).HAS_TICKETS).toBe(false);
	});
});
