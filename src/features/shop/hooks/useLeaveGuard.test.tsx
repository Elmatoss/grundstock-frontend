import {
	createBrowserHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { useLeaveGuard } from "./useLeaveGuard";

const state = { isOrdering: false };
const alert = vi.fn();

function Shop() {
	useLeaveGuard(() => state.isOrdering);
	return "the shop";
}

const settle = () => act(() => new Promise((done) => setTimeout(done, 20)));

/** The shop in the real router, with another page to go to. */
async function open() {
	window.history.replaceState(null, "", "/tickets");
	const root = createRootRoute();
	const router = createRouter({
		history: createBrowserHistory(),
		routeTree: root.addChildren([
			createRoute({
				getParentRoute: () => root,
				path: "/tickets",
				component: Shop,
			}),
			createRoute({
				getParentRoute: () => root,
				path: "/lineup",
				component: () => "the lineup",
			}),
		]),
	});
	render(<RouterProvider router={router as never} />);
	await settle();
	return async (href: string) => {
		void router.navigate({ href });
		await settle();
	};
}

describe("useLeaveGuard", () => {
	beforeEach(() => {
		state.isOrdering = false;
		alert.mockReset();
		vi.stubGlobal("alert", alert);
		vi.stubGlobal("scrollTo", vi.fn());
	});
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
	});

	it("waits for the answer while an order is under way", async () => {
		const goTo = await open();
		state.isOrdering = true;
		await goTo("/lineup");
		expect(alert).toHaveBeenCalledExactlyOnceWith(m.shop_leave_ordering());
		expect(screen.getByText("the shop")).toBeDefined();
	});

	it("lets go of the page before and after that", async () => {
		const goTo = await open();
		await goTo("/lineup");
		expect(alert).not.toHaveBeenCalled();
		expect(screen.getByText("the lineup")).toBeDefined();
	});

	it("doesn't mind a jump within the page", async () => {
		await open();
		state.isOrdering = true;
		window.location.hash = "main";
		await settle();
		expect(window.location.hash).toBe("#main");
		expect(alert).not.toHaveBeenCalled();
	});
});
