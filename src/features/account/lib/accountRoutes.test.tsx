import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serverHtml, visit } from "#/features/admin/testingRoutes";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

let isSignedIn = true;

beforeEach(() => {
	overwriteGetLocale(() => "de");
	isSignedIn = true;
	GET.mockReset().mockImplementation(async (path: string) => {
		if (!isSignedIn) {
			return {
				error: { errorCode: "UNAUTHENTICATED" },
				response: new Response(null, { status: 401 }),
			};
		}
		return {
			data:
				path === "/account"
					? { id: "a", email: "a@example.com", role: "visitor", locale: "de" }
					: [],
			response: new Response(null, { status: 200 }),
		};
	});
	vi.stubGlobal("scrollTo", () => {});
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

const PAGES: [string, () => string, () => string][] = [
	["/konto", m.account_title, m.account_tab_account],
	["/konto/tickets", m.account_tickets_title, m.account_tab_tickets],
	["/konto/bestellungen", m.account_orders_title, m.account_tab_orders],
];

describe.each(PAGES)("%s", (path, title, tab) => {
	it("is one of the account's tabs", async () => {
		await visit(path);

		expect(
			await screen.findByRole("heading", { level: 1, name: title() }),
		).toBeDefined();
		const tabs = screen.getByRole("navigation", { name: m.account_title() });
		expect(
			[...tabs.querySelectorAll("a")].map((link) => [
				link.textContent,
				link.getAttribute("aria-current"),
			]),
		).toEqual(
			PAGES.map(([, , each]) => [each(), each === tab ? "page" : null]),
		);
	});

	it("asks for the login first, and is where that leads", async () => {
		isSignedIn = false;
		const router = await visit(path);

		expect(router.state.location.pathname).toBe("/konto/anmelden");
		expect(router.state.location.search).toEqual({ redirect: path });
		expect(
			await screen.findByRole("heading", { level: 1, name: m.login_title() }),
		).toBeDefined();
	});
});

it("the ticket code form needs no login, and the login leads to it", async () => {
	isSignedIn = false;
	await visit("/konto/anmelden");
	const link = await screen.findByRole("link", { name: m.ticket_to_code() });
	expect(link.getAttribute("href")).toBe("/ticket/code");
	cleanup();

	const router = await visit("/ticket/code");
	expect(router.state.location.pathname).toBe("/ticket/code");
	expect(
		await screen.findByRole("heading", {
			level: 1,
			name: m.ticket_code_title(),
		}),
	).toBeDefined();
});

it.each([
	["/konto/anmelden", ["email", "password"]],
	["/konto/registrieren", ["email"]],
	["/konto/passwort-vergessen", ["email"]],
	["/konto/passwort-zuruecksetzen?token=t", ["password"]],
	[
		"/konto/registrierung-bestaetigen?token=t",
		["firstName", "lastName", "password"],
	],
])("%s has a form that sends nothing before the script runs", async (path, names) => {
	const page = document.createElement("div");
	page.innerHTML = await serverHtml(path);

	expect([...page.querySelectorAll("form")].map((form) => form.method)).toEqual(
		["dialog"],
	);
	// Password managers go by the names, so those stay
	expect(
		[...page.querySelectorAll("form input")].map((input) =>
			input.getAttribute("name"),
		),
	).toEqual(names);
});
