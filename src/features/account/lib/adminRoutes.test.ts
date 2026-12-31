import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { EDITION, OPEN_ORDER } from "#/features/admin/testing";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { routeTree } from "#/routeTree.gen";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const ANSWERS: Record<string, unknown> = {
	"/edition": [EDITION],
	"/edition/{id}/product": { products: [], shiftCoverage: [] },
	"/edition/{id}/sales": { products: [], partlyRefundedCents: 0 },
	"/order/{id}": OPEN_ORDER,
	"/mail": { data: [], meta: { offset: 0, limit: 10, totalCount: 0 } },
};

/** Where an account with this role ends up, and what was asked on the way. */
async function visit(path: string, role: string) {
	GET.mockReset().mockImplementation(async (asked: string) => ({
		data:
			asked === "/account"
				? { id: "a", email: "a@example.com", role }
				: (ANSWERS[asked] ?? []),
		response: new Response(null, { status: 200 }),
	}));
	const router = createRouter({
		routeTree,
		context: getContext(),
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	await router.load();
	return {
		path: router.state.location.pathname,
		asked: GET.mock.calls.map(([asked]) => asked).sort(),
	};
}

const SHIFT_LISTS = [
	"/edition",
	"/edition/{id}/shift",
	"/edition/{id}/shift-type",
	"/team",
];

describe.each([
	["/admin/festivals", ["/edition"]],
	["/admin/gewerke", ["/team"]],
	["/admin/schichten", SHIFT_LISTS],
	["/admin/schichten/neu", SHIFT_LISTS],
	["/admin/produkte", ["/edition", "/edition/{id}/product"]],
	// Its orders load on the page, which alone knows the search
	["/admin/bestellungen", ["/edition"]],
	[`/admin/bestellungen/${OPEN_ORDER.id}`, ["/edition", "/order/{id}"]],
	["/admin/auswertung", ["/edition", "/edition/{id}/sales"]],
	["/admin/mails", ["/mail"]],
])("%s", (path, lists) => {
	it("sends an account without the admin role away, asking for nothing", async () => {
		expect(await visit(path, "shift_lead")).toEqual({
			path: "/konto",
			asked: ["/account"],
		});
	});

	it("lets an admin in and loads its lists", async () => {
		expect(await visit(path, "admin")).toEqual({
			path,
			asked: ["/account", ...lists],
		});
	});
});

it.each([
	["?offset=20", 20],
	["?offset=-1", 0],
	["?offset=x", 0],
	["", 0],
])("/admin/mails%s loads the page the address names", async (search, offset) => {
	await visit(`/admin/mails${search}`, "admin");
	expect(GET).toHaveBeenCalledWith(
		"/mail",
		expect.objectContaining({ params: { query: { offset, limit: 10 } } }),
	);
});
