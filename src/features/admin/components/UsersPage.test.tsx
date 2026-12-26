import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { goTo, NOW, ok, open } from "../testing";
import { UsersPage } from "./UsersPage";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<object>()),
	...(await import("../testing")).fakeRouter,
}));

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

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	goTo({});
	GET.mockReset().mockImplementation(async (path: string) =>
		path === "/account"
			? ok({ ...USER, id: "a", role: "admin" })
			: ok({ data: [USER], meta: { offset: 0, limit: 10, totalCount: 1 } }),
	);
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

it("still lists the accounts, under a title of its own", async () => {
	await open(<UsersPage />);
	expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
		m.admin_tab_users(),
	);
	expect(screen.getByText("vera@example.com")).toBeTruthy();
	expect(
		screen.getByLabelText(m.admin_role_for({ email: "vera@example.com" })),
	).toBeTruthy();
});
