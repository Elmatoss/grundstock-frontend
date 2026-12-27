import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TicketsLink } from "./TicketsLink";

describe("TicketsLink", () => {
	afterEach(cleanup);

	it("opens our shop in the same tab", () => {
		render(<TicketsLink>Tickets</TicketsLink>);
		const link = screen.getByRole("link");
		expect(link.getAttribute("href")).toBe("/tickets");
		expect(link.getAttribute("target")).toBeNull();
	});
});
