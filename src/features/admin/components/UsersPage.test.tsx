import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { button, field, ok, refused } from "../testing";
import { visit } from "../testingRoutes";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const USER = {
	id: "u1",
	email: "vera@example.com",
	firstName: "Vera",
	lastName: "Visitor",
	locale: "de",
	role: "visitor",
	hasPassword: true,
	emailVerifiedAt: "2026-10-01T12:00:00.000Z",
	createdAt: "2026-10-01T12:00:00.000Z",
};

interface UserInit {
	params: { query: { offset: number; search?: string } };
}

/** 21 accounts, of which a search finds one. */
async function answer(path: string, init?: UserInit) {
	if (path === "/account") return ok({ ...USER, id: "a", role: "admin" });
	const { offset = 0, search } = init?.params.query ?? {};
	return ok({
		data: [USER],
		meta: { offset, limit: 10, totalCount: search ? 1 : 21 },
	});
}

beforeEach(() => {
	overwriteGetLocale(() => "de");
	GET.mockReset().mockImplementation(answer);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

const lastAsked = () =>
	GET.mock.calls.filter(([path]) => path === "/user").at(-1)?.[1].params.query;

const input = () => screen.getByRole<HTMLInputElement>("searchbox");

async function search(text: string) {
	fireEvent.change(input(), { target: { value: text } });
	fireEvent.click(button(m.admin_search_submit()));
	await waitFor(() =>
		expect(lastAsked()).toMatchObject({
			search: text.trim() || undefined,
			offset: 0,
		}),
	);
}

it("lists the accounts, under a title of its own", async () => {
	await visit("/admin");
	expect(await screen.findByText("vera@example.com")).toBeTruthy();
	expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
		m.admin_tab_users(),
	);
	expect(
		screen.getByLabelText(m.admin_role_for({ email: "vera@example.com" })),
	).toBeTruthy();
});

it("keeps what's searched for out of the address, and the rest in it", async () => {
	const router = await visit("/admin?offset=10&role=visitor&sortBy=email");
	const addresses: string[] = [];
	router.history.subscribe(({ location }) => addresses.push(location.href));
	await screen.findByText("11–11 von 21");

	await search(" vera@example.com ");
	expect(await screen.findByText("1–1 von 1")).toBeTruthy();
	expect(lastAsked()).toEqual({
		offset: 0,
		limit: 10,
		sortBy: "email",
		sortDir: "desc",
		search: "vera@example.com",
		role: "visitor",
	});
	expect(addresses).toEqual(["/admin?role=visitor&sortBy=email"]);
	// Nor can the browser put it there, or offer it later
	expect(input().name).toBe("");
	expect(input().autocomplete).toBe("off");
	// The page before belongs to another search
	expect(router.history.length).toBe(1);
});

it("keeps the search when the role or the page changes", async () => {
	GET.mockImplementation(async (path: string, init?: UserInit) => {
		if (path === "/account") return answer(path);
		const { offset = 0 } = init?.params.query ?? {};
		return ok({ data: [USER], meta: { offset, limit: 10, totalCount: 21 } });
	});
	const router = await visit("/admin");
	await screen.findByText("1–1 von 21");
	await search("vera");
	fireEvent.click(button(m.admin_page_next()));
	await waitFor(() =>
		expect(lastAsked()).toMatchObject({ search: "vera", offset: 10 }),
	);
	fireEvent.change(field(m.admin_role_filter()), {
		target: { value: "admin" },
	});
	fireEvent.click(button(m.admin_search_submit()));
	await waitFor(() =>
		expect(lastAsked()).toMatchObject({
			search: "vera",
			offset: 0,
			role: "admin",
		}),
	);
	expect(router.state.location.href).toBe("/admin?role=admin");
	expect(input().value).toBe("vera");
});

it("doesn't go by a search in an old link", async () => {
	await visit("/admin?search=vera%40example.com&role=visitor");
	await screen.findByText("vera@example.com");
	expect(lastAsked()).toMatchObject({ search: undefined, role: "visitor" });
	expect(input().value).toBe("");
});

it("can be asked for again when the accounts didn't load", async () => {
	GET.mockImplementation(async (path: string) =>
		path === "/account" ? answer(path) : refused(503, "UNAVAILABLE"),
	);
	await visit("/admin");
	expect((await screen.findByRole("alert")).textContent).toContain(
		m.admin_users_failed(),
	);
	GET.mockImplementation(answer);
	fireEvent.click(button(m.admin_retry()));
	expect(await screen.findByText("vera@example.com")).toBeTruthy();
});
