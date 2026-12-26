import { QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { routeTree } from "#/routeTree.gen";
import {
	answerGet,
	field,
	OPEN_ORDER,
	PAST_EDITION,
	refused,
	resetSays,
	says,
} from "./testing";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

beforeEach(() => {
	overwriteGetLocale(() => "de");
	resetSays();
	GET.mockReset().mockImplementation(answerGet);
	// Nothing is asked of the CMS
	vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
	// The shell is a whole document, which can't be rendered into one
	Object.assign(routeTree.options, { shellComponent: undefined });
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

/** The real routes, as an admin. */
async function visit(path: string) {
	const { queryClient } = getContext();
	queryClient.setDefaultOptions({ queries: { retry: false } });
	const router = createRouter({
		routeTree,
		context: { queryClient },
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	await router.load();
	render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
	return router;
}

it.each([
	["that doesn't exist", OPEN_ORDER.id, refused(404, "NOT_FOUND")],
	["whose id isn't one", "x", refused(400, "VALIDATION_FAILED", ["id"])],
])("an order %s is missing, and leads back to the list", async (_what, id, answer) => {
	GET.mockImplementation(async (path: string, init) =>
		path === "/order/{id}" ? answer : answerGet(path, init),
	);
	await visit(`/admin/bestellungen/${id}`);
	expect(await screen.findByText(m.admin_order_missing())).toBeTruthy();
	fireEvent.click(screen.getByRole("link", { name: m.admin_back_to_orders() }));
	expect(await screen.findByLabelText(m.admin_orders_search())).toBeTruthy();
});

it("the search is kept from the list to an order and back, never in an address", async () => {
	says.orders = [
		OPEN_ORDER,
		{ ...OPEN_ORDER, id: PAST_EDITION.id, reference: "GS27-000001", lines: [] },
	];
	const router = await visit("/admin/bestellungen");
	const addresses: string[] = [];
	router.history.subscribe(({ location }) => addresses.push(location.href));
	await screen.findByRole("link", { name: "GS27-000001" });

	fireEvent.change(field(m.admin_orders_search()), {
		target: { value: "hanno@example.com" },
	});
	fireEvent.click(
		screen.getByRole("button", { name: m.admin_search_submit() }),
	);
	await waitFor(() =>
		expect(screen.queryByRole("link", { name: "GS27-000001" })).toBeNull(),
	);
	fireEvent.click(await screen.findByRole("link", { name: "GS27-7KQ4M9" }));
	fireEvent.click(
		await screen.findByRole("link", { name: m.admin_back_to_orders() }),
	);

	const input = await screen.findByLabelText<HTMLInputElement>(
		m.admin_orders_search(),
	);
	expect(input.value).toBe("hanno@example.com");
	expect(await screen.findByRole("link", { name: "GS27-7KQ4M9" })).toBeTruthy();
	expect(screen.queryByRole("link", { name: "GS27-000001" })).toBeNull();
	expect(addresses).toEqual([
		`/admin/bestellungen/${OPEN_ORDER.id}`,
		"/admin/bestellungen?year=2027",
	]);
});
