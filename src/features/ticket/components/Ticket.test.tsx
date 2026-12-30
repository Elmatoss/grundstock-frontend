import {
	focusManager,
	onlineManager,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	button,
	click,
	field,
	lost,
	ok,
	refused,
	type,
} from "#/features/admin/testing";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { m } from "#/paraglide/messages";
import { Route as TicketRoute } from "#/routes/ticket";
import { ticketKeys } from "../api/ticket";
import type { ManagedTicket } from "../types";
import { QrCode } from "./QrCode";
import { Ticket } from "./Ticket";

const { GET, PUT } = vi.hoisted(() => ({ GET: vi.fn(), PUT: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET, PUT } }));
vi.mock("@tanstack/react-router", async (original) => ({
	...(await original<typeof import("@tanstack/react-router")>()),
	Link: ({ to, children }: { to: string; children: ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

const TOKEN = "secret-token";
const MINUTE = 60_000;

const TICKET: ManagedTicket = {
	code: "VERA00000001",
	status: "valid",
	holder: { firstName: "Vera", lastName: "Visitor" },
	product: {
		kind: "ticket",
		name: { de: "Festivalticket", en: "Festival ticket" },
	},
	shift: {
		name: { de: "Ausschank", en: "Serving drinks" },
		teamName: { de: "Bar", en: "Bar crew" },
		startsAt: "2027-08-13T16:00:00.000Z",
		endsAt: "2027-08-13T20:00:00.000Z",
	},
	edition: {
		year: 2027,
		startsAt: "2027-08-12T12:00:00.000Z",
		endsAt: "2027-08-15T10:00:00.000Z",
	},
};

/** What the API says from now on. */
function apiSays(ticket: Partial<ManagedTicket> = {}) {
	GET.mockImplementation(async () => ({
		data: { ...TICKET, ...ticket },
		response: new Response(null, { status: 200 }),
	}));
}

function apiFails(status: number, errorCode: string, headers?: HeadersInit) {
	GET.mockImplementation(async () => ({
		error: { errorCode },
		response: new Response(null, { status, headers }),
	}));
}

function apiIsGone() {
	GET.mockRejectedValue(new TypeError("Failed to fetch"));
}

function newClient() {
	return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function page(client = newClient()) {
	return (
		<QueryClientProvider client={client}>
			<Ticket token={TOKEN} />
		</QueryClientProvider>
	);
}

function pass(ms = 10) {
	return act(() => vi.advanceTimersByTimeAsync(ms));
}

async function open(client?: QueryClient) {
	const view = render(page(client));
	await pass();
	return view;
}

/** Back in the tab after two minutes, when the page asks again. */
async function comeBack() {
	focusManager.setFocused(false);
	await pass(2 * MINUTE);
	focusManager.setFocused(true);
	await pass();
}

/** From a hole in the network. */
async function reconnect() {
	await act(async () => onlineManager.setOnline(false));
	await act(async () => onlineManager.setOnline(true));
	await pass();
}

async function retry() {
	fireEvent.click(screen.getByRole("button", { name: m.ticket_retry() }));
	await pass();
}

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const qrCode = () => screen.queryByRole("img");
const text = () => document.body.textContent ?? "";
const modulesOf = (svg: Element | null) =>
	svg?.querySelector("path")?.getAttribute("d");

describe("Ticket", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		GET.mockReset();
	});
	afterEach(() => {
		cleanup();
		focusManager.setFocused(undefined);
		onlineManager.setOnline(true);
		window.history.replaceState(null, "", "/");
		vi.useRealTimers();
	});

	it("leaves the ticket to the browser", () => {
		const html = renderToString(page());

		expect(html).toContain(m.state_loading());
		expect(html).not.toContain(TOKEN);
		expect(GET).not.toHaveBeenCalled();
	});

	it("shows a valid ticket with its QR code and shift", async () => {
		apiSays();
		await open();

		expect(GET).toHaveBeenCalledExactlyOnceWith("/ticket/manage", {
			params: { query: { token: TOKEN } },
			signal: expect.any(AbortSignal),
		});
		expect(title()).toBe("Festivalticket");
		expect(qrCode()?.getAttribute("aria-label")).toContain("VERA00000001");
		expect(renderToString(<QrCode value="VERA00000001" label="" />)).toContain(
			modulesOf(qrCode()),
		);
		// To type in when it can't be scanned
		expect(screen.getByText("VERA00000001")).toBeDefined();
		expect(text()).toContain("Vera Visitor");
		expect(text()).toContain("Bar, Ausschank");
		expect(text()).toContain("18:00–22:00");
		expect(text()).toContain("12.–15. August 2027");
		expect(text()).toContain(m.ticket_show());
		expect(text()).toContain(m.ticket_screenshot());
	});

	it("shows it in English under /en", async () => {
		window.history.replaceState(null, "", "/en/ticket");
		apiSays();
		await open();

		expect(title()).toBe("Festival ticket");
		expect(text()).toContain("Show this QR code at the entrance");
		expect(text()).toContain("Bar crew, Serving drinks");
		expect(text()).toMatch(/12\s?–\s?15 August 2027/);
	});

	it("shows a ticket without a shift", async () => {
		apiSays({ shift: null });
		await open();

		expect(qrCode()).not.toBeNull();
		expect(screen.queryByText(m.ticket_shift())).toBeNull();
	});

	it("shows a shuttle seat, which is for boarding", async () => {
		const name = { de: "Shuttle, Do 12:00", en: "Shuttle, Thu 12:00" };
		apiSays({ product: { kind: "shuttle", name }, shift: null });
		await open();

		expect(title()).toBe("Shuttle, Do 12:00");
		expect(qrCode()).not.toBeNull();
		expect(text()).toContain(m.ticket_show_shuttle());
		expect(text()).not.toContain(m.ticket_show());
	});

	it("shows a cancelled ticket without anything to get in with", async () => {
		apiSays({ status: "cancelled" });
		await open();

		expect(title()).toBe(m.ticket_cancelled_title());
		expect(text()).toContain("Vera Visitor");
		expect(text()).toContain("Festivalticket");
		expect(qrCode()).toBeNull();
		expect(text()).not.toContain("VERA00000001");
		expect(text()).not.toContain(m.ticket_screenshot());
		// The API still sends a shift that had started by then
		expect(text()).not.toContain("Ausschank");
	});

	it("takes the QR code away once the ticket is cancelled", async () => {
		apiSays();
		await open();
		apiSays({ status: "cancelled", shift: null });
		await comeBack();

		expect(title()).toBe(m.ticket_cancelled_title());
		expect(qrCode()).toBeNull();
	});

	it("says so when it can't ask whether a cancelled ticket still is", async () => {
		apiSays({ status: "cancelled" });
		await open();
		apiIsGone();
		await comeBack();
		expect(title()).toBe(m.ticket_cancelled_title());
		expect(text()).toContain(m.ticket_error_stale());

		apiSays();
		await retry();
		expect(qrCode()).not.toBeNull();
	});

	it.each([
		"INVALID_TOKEN",
		"VALIDATION_FAILED",
	])("says that the link doesn't work, and doesn't ask again: %s", async (code) => {
		apiFails(400, code);
		await open();
		await comeBack();
		await reconnect();

		expect(title()).toBe(m.invalid_link_title());
		expect(text()).toContain(m.ticket_not_found_text());
		expect(GET).toHaveBeenCalledOnce();
	});

	it("takes the QR code away once the link was replaced", async () => {
		apiSays();
		await open();
		apiFails(400, "INVALID_TOKEN");
		await comeBack();

		expect(title()).toBe(m.invalid_link_title());
		expect(qrCode()).toBeNull();
	});

	it.each([
		["no connection", () => apiIsGone(), () => m.error_network()],
		["500", () => apiFails(500, "INTERNAL"), () => m.error_internal()],
		[
			"429",
			() => apiFails(429, "TOO_MANY_REQUESTS", { "Retry-After": "120" }),
			() => m.error_too_many_requests_wait({ minutes: 2 }),
		],
		[
			"a proxy's 400",
			() => apiFails(400, "<html>"),
			() => m.error_bad_request(),
		],
	])("doesn't blame the link for a failed request, and tries again: %s", async (_, fail, message) => {
		fail();
		await open();

		expect(screen.getByRole("alert").textContent).toBe(message());
		expect(text()).not.toContain(m.invalid_link_title());

		apiSays();
		await retry();
		expect(qrCode()).not.toBeNull();
	});

	it("says so from the first failure on, while it goes on trying", async () => {
		apiIsGone();
		await open(getContext().queryClient);
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());
		expect(GET).toHaveBeenCalledOnce();

		apiSays();
		await pass(1000);
		expect(qrCode()).not.toBeNull();
	});

	it("asks anew at a tap, even while a request hangs", async () => {
		apiIsGone();
		await open(getContext().queryClient);
		GET.mockReturnValue(new Promise(() => {}));
		await pass(1000);
		expect(GET).toHaveBeenCalledTimes(2);

		apiSays();
		await retry();
		expect(GET).toHaveBeenCalledTimes(3);
		expect(qrCode()).not.toBeNull();
	});

	it("tries a failed request again once the connection is back", async () => {
		apiIsGone();
		await open();
		apiSays();
		await reconnect();
		expect(qrCode()).not.toBeNull();
	});

	it("says so without a connection, and goes on by itself once there's one", async () => {
		onlineManager.setOnline(false);
		apiSays();
		await open();
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());

		await act(async () => onlineManager.setOnline(true));
		await pass();
		expect(qrCode()).not.toBeNull();
	});

	it("doesn't bring a dead link's QR code back when it's opened again without a connection", async () => {
		const client = newClient();
		apiSays();
		const { unmount } = await open(client);
		apiFails(400, "INVALID_TOKEN");
		await comeBack();
		unmount();
		await pass(10 * MINUTE);
		apiIsGone();
		await open(client);

		expect(title()).toBe(m.invalid_link_title());
		expect(qrCode()).toBeNull();
	});

	it("keeps the QR code when asking again fails", async () => {
		apiSays();
		await open();
		apiIsGone();
		await comeBack();

		expect(GET).toHaveBeenCalledTimes(2);
		expect(qrCode()).not.toBeNull();
		expect(text()).toContain(m.ticket_error_stale());

		apiSays();
		await retry();
		expect(qrCode()).not.toBeNull();
		expect(text()).not.toContain(m.ticket_error_stale());
	});

	it("keeps the QR code offline", async () => {
		apiSays();
		await open();
		onlineManager.setOnline(false);
		await comeBack();

		expect(qrCode()).not.toBeNull();
		expect(GET).toHaveBeenCalledOnce();
	});

	it("still has the QR code offline after an hour on another page", async () => {
		const client = newClient();
		apiSays();
		const { unmount } = await open(client);
		unmount();
		onlineManager.setOnline(false);
		await pass(60 * MINUTE);
		await open(client);

		expect(qrCode()).not.toBeNull();
		expect(GET).toHaveBeenCalledOnce();
	});

	it("goes on asking after a proxy's 404, which says nothing about the link", async () => {
		apiSays();
		await open();
		apiFails(404, "<html>");
		await comeBack();
		expect(qrCode()).not.toBeNull();

		apiSays({ status: "cancelled" });
		await comeBack();
		expect(title()).toBe(m.ticket_cancelled_title());
	});

	it("asks at most once a minute, and waits out a 429", async () => {
		apiSays();
		await open();
		focusManager.setFocused(false);
		focusManager.setFocused(true);
		await pass();
		expect(GET).toHaveBeenCalledOnce();

		apiFails(429, "TOO_MANY_REQUESTS", { "Retry-After": "600" });
		await comeBack();
		expect(GET).toHaveBeenCalledTimes(2);
		await comeBack();
		await reconnect();
		expect(GET).toHaveBeenCalledTimes(2);
		expect(qrCode()).not.toBeNull();
	});
});

describe("changing who the ticket is for, by its link", () => {
	const NEW_EMAIL = "nora@example.com";
	const isDead = () => apiFails(400, "INVALID_TOKEN");

	beforeEach(() => {
		vi.useFakeTimers();
		GET.mockReset();
		PUT.mockReset().mockResolvedValue(ok(undefined, 204));
		apiSays();
	});
	afterEach(() => {
		cleanup();
		focusManager.setFocused(undefined);
		onlineManager.setOnline(true);
		vi.useRealTimers();
	});

	function rename() {
		type(m.field_first_name(), " Nora ");
		type(m.field_last_name(), "Neu");
	}

	/** Sends another address, and the link does `next` from then on. */
	async function passOn(
		next: () => void,
		answer: () => unknown = () => ok(undefined, 204),
	) {
		await click(m.ticket_change());
		rename();
		type(m.field_email(), NEW_EMAIL);
		PUT.mockImplementation(async () => {
			next();
			return answer();
		});
		await click(m.ticket_change_submit_email());
	}

	it("changes the name, without an address, and keeps the QR code", async () => {
		await open();
		await click(m.ticket_change());
		expect(field(m.field_first_name()).value).toBe("Vera");
		expect(field(m.field_email()).value).toBe("");
		rename();
		apiSays({ holder: { firstName: "Nora", lastName: "Neu" } });
		await click(m.ticket_change_submit());

		expect(PUT).toHaveBeenCalledExactlyOnceWith("/ticket/manage/holder", {
			body: { firstName: "Nora", lastName: "Neu", token: TOKEN },
			signal: expect.any(AbortSignal),
		});
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(text()).toContain("Nora Neu");
		expect(text()).toContain(m.ticket_change_done_name());
		expect(qrCode()).not.toBeNull();
		expect(GET).toHaveBeenCalledTimes(2);
	});

	it("says what stops working before it sends an address", async () => {
		await open();
		await click(m.ticket_change());
		expect(text()).not.toContain(m.ticket_change_warning());
		type(m.field_email(), NEW_EMAIL);

		expect(text()).toContain(m.ticket_change_warning());
		expect(button(m.ticket_change_submit_email())).toBeDefined();
		expect(PUT).not.toHaveBeenCalled();
	});

	it("takes the ticket away once it went to another address", async () => {
		const client = newClient();
		const others = { ...TICKET, code: "OTHER0000001" };
		client.setQueryData(ticketKeys.managed("another-ticket"), others);
		client.setQueryData(ticketKeys.managed("the-buyers-link"), TICKET);
		client.setQueryData(ticketKeys.ofAccount("a"), [TICKET]);
		await open(client);
		await passOn(isDead);

		expect(PUT).toHaveBeenCalledExactlyOnceWith("/ticket/manage/holder", {
			body: {
				firstName: "Nora",
				lastName: "Neu",
				email: NEW_EMAIL,
				token: TOKEN,
			},
			signal: expect.any(AbortSignal),
		});
		expect(title()).toBe(m.ticket_passed_on_title());
		expect(text()).toContain(m.ticket_passed_on_text({ email: NEW_EMAIL }));
		expect(
			screen.getByRole("link", { name: m.ticket_to_account() }),
		).toHaveProperty("pathname", "/konto/tickets");
		expect(qrCode()).toBeNull();
		// Nothing shows the old code any more, and other tickets stay
		expect(JSON.stringify(client.getQueriesData({}))).not.toContain(
			TICKET.code,
		);
		expect(client.getQueryData(ticketKeys.managed("another-ticket"))).toBe(
			others,
		);
	});

	it("says the ordinary thing about the dead link once the page is opened anew", async () => {
		const { unmount } = await open();
		await passOn(isDead);
		unmount();
		await open();

		expect(title()).toBe(m.invalid_link_title());
		expect(text()).toContain(m.ticket_not_found_text());
		expect(
			screen.getAllByRole("link").map((link) => link.getAttribute("href")),
		).toEqual(expect.arrayContaining(["/konto/tickets", "/ticket/code"]));
	});

	it("keeps the QR code if the ticket went to that address before", async () => {
		await open();
		await passOn(() =>
			apiSays({ holder: { firstName: "Nora", lastName: "Neu" } }),
		);

		expect(qrCode()).not.toBeNull();
		expect(text()).toContain(m.ticket_change_done_same({ email: NEW_EMAIL }));
	});

	it("doesn't take a link that's dead for another reason for passed on", async () => {
		await open();
		await passOn(() =>
			apiSays({ holder: { firstName: "Nora", lastName: "Neu" } }),
		);
		await passOn(isDead, () => refused(400, "INVALID_TOKEN"));
		await click(m.admin_cancel());

		expect(title()).toBe(m.invalid_link_title());
		expect(text()).not.toContain(NEW_EMAIL);
	});

	it("says nothing about a change any more once the ticket is cancelled", async () => {
		await open();
		await passOn(() => apiSays({ status: "cancelled", shift: null }));

		expect(title()).toBe(m.ticket_cancelled_title());
		expect(text()).not.toContain(NEW_EMAIL);
	});

	it("doesn't show the old QR code while it can't ask, and goes on once it can", async () => {
		await open();
		await passOn(apiIsGone);
		expect(qrCode()).toBeNull();
		expect(text()).toContain(m.ticket_change_checking({ email: NEW_EMAIL }));

		isDead();
		await retry();
		expect(title()).toBe(m.ticket_passed_on_title());
	});

	it("doesn't show the old QR code offline", async () => {
		await open();
		await passOn(() => onlineManager.setOnline(false));

		expect(qrCode()).toBeNull();
		expect(text()).toContain(m.ticket_change_checking({ email: NEW_EMAIL }));
	});

	describe("when no answer comes", () => {
		it("takes a dead link as a sign that it was changed", async () => {
			await open();
			await passOn(isDead, lost);

			expect(title()).toBe(m.ticket_passed_on_likely_title());
			expect(text()).toContain(
				m.ticket_passed_on_likely_text({ email: NEW_EMAIL }),
			);
			expect(PUT).toHaveBeenCalledOnce();
		});

		it("says that it wasn't changed so far if the ticket is as before", async () => {
			await open();
			await passOn(
				() => apiSays(),
				() => refused(500, "INTERNAL"),
			);

			expect(text()).toContain(m.ticket_change_not_made());
			expect(qrCode()).not.toBeNull();
			expect(PUT).toHaveBeenCalledOnce();

			// It got through after all
			isDead();
			await comeBack();
			expect(qrCode()).toBeNull();
			expect(title()).toBe(m.invalid_link_title());
		});

		it("still takes it for changed if only the next try finds the link dead", async () => {
			await open();
			await passOn(() => apiSays(), lost);
			expect(text()).toContain(m.ticket_change_not_made());
			await passOn(isDead, () => refused(400, "INVALID_TOKEN"));
			await click(m.admin_cancel());

			expect(title()).toBe(m.ticket_passed_on_likely_title());
		});

		it("goes by the name if the link still works", async () => {
			await open();
			await passOn(
				() => apiSays({ holder: { firstName: "Nora", lastName: "Neu" } }),
				lost,
			);

			expect(text()).toContain(m.ticket_change_done_same({ email: NEW_EMAIL }));
		});

		it("shows no QR code as long as nobody knows whether it's valid", async () => {
			await open();
			await passOn(apiIsGone, lost);

			expect(qrCode()).toBeNull();
			expect(text()).toContain(m.ticket_change_no_answer());
			expect(PUT).toHaveBeenCalledOnce();
		});

		it("keeps the dialog open after a name, which can be sent again", async () => {
			await open();
			await click(m.ticket_change());
			rename();
			PUT.mockImplementationOnce(lost);
			await click(m.ticket_change_submit());
			expect(screen.getByRole("dialog").textContent).toContain(
				m.ticket_change_unknown(),
			);

			await click(m.ticket_change_submit());
			expect(PUT).toHaveBeenCalledTimes(2);
			expect(text()).toContain(m.ticket_change_done_name());
		});
	});

	it.each([
		["the link", 400, "INVALID_TOKEN", m.ticket_change_refused_link],
		["a cancelled ticket", 409, "CONFLICT", m.ticket_change_refused_cancelled],
		["a mail", 409, "MAIL_UNDER_WAY", m.ticket_change_refused_mail],
		["the limit", 429, "TOO_MANY_REQUESTS", m.ticket_change_refused_limit],
	])("says why nothing was changed, and sends nothing again: %s", async (_, status, code, message) => {
		await open();
		await passOn(
			() => {},
			() => refused(status, code),
		);

		expect(screen.getByRole("dialog").textContent).toContain(message());
		expect(field(m.field_email()).value).toBe(NEW_EMAIL);
		expect(PUT).toHaveBeenCalledOnce();
	});

	it("says how long the limit lasts", async () => {
		await open();
		await passOn(
			() => {},
			() => ({
				error: { errorCode: "TOO_MANY_REQUESTS" },
				response: new Response(null, {
					status: 429,
					headers: { "Retry-After": "1200" },
				}),
			}),
		);

		expect(text()).toContain(
			m.ticket_change_refused_limit_wait({ minutes: 20 }),
		);
	});

	it("shows the ticket as it is now, behind a refusal that says it's another", async () => {
		await open();
		await passOn(
			() => apiSays({ status: "cancelled", shift: null }),
			() => refused(409, "CONFLICT"),
		);
		await click(m.admin_cancel());

		expect(title()).toBe(m.ticket_cancelled_title());
		expect(qrCode()).toBeNull();
		expect(
			screen.queryByRole("button", { name: m.ticket_change() }),
		).toBeNull();
	});

	it("marks the field the API refused", async () => {
		await open();
		await passOn(
			() => {},
			() => refused(400, "VALIDATION_FAILED", ["email"]),
		);

		expect(field(m.field_email()).getAttribute("aria-invalid")).toBe("true");
		type(m.field_email(), "nora@example.org");
		await pass();
		expect(field(m.field_email()).getAttribute("aria-invalid")).toBeNull();
	});

	it("sends a second click's change only once", async () => {
		await open();
		await click(m.ticket_change());
		type(m.field_email(), NEW_EMAIL);
		PUT.mockReturnValue(new Promise(() => {}));
		const submit = button(m.ticket_change_submit_email());
		act(() => {
			submit.click();
			submit.click();
		});
		await pass();

		expect(PUT).toHaveBeenCalledOnce();
		expect(field(m.field_email()).disabled).toBe(true);
	});

	it("offers no change of a cancelled ticket", async () => {
		apiSays({ status: "cancelled" });
		await open();

		expect(
			screen.queryByRole("button", { name: m.ticket_change() }),
		).toBeNull();
	});
});

describe("the ticket's route", () => {
	beforeEach(() => {
		GET.mockReset();
		apiSays();
	});
	afterEach(cleanup);

	async function openLink(search: string) {
		const root = createRootRoute();
		const { validateSearch, component } = TicketRoute.options;
		const router = createRouter({
			history: createMemoryHistory({ initialEntries: [`/ticket${search}`] }),
			routeTree: root.addChildren([
				createRoute({
					getParentRoute: () => root,
					path: "/ticket",
					validateSearch,
					component,
				}),
			]),
		});
		render(
			<QueryClientProvider client={newClient()}>
				<RouterProvider router={router as never} />
			</QueryClientProvider>,
		);
		await screen.findByRole("heading", { level: 1 });
	}

	it.each([
		["as the API makes them", "local-manage-token-vera-festival-ticket-000"],
		["as long as the API takes them", "x".repeat(128)],
	])("shows the ticket of the link's token: %s", async (_, token) => {
		await openLink(`?token=${token}`);

		expect(await screen.findByRole("img")).toBeDefined();
		expect(GET.mock.calls[0]?.[1].params.query).toEqual({ token });
	});

	it.each([
		["no", ""],
		["an empty", "?token="],
		["an over-long", `?token=${"x".repeat(129)}`],
	])("says that a link with %s token doesn't work", async (_, search) => {
		await openLink(search);

		expect(title()).toBe(m.invalid_link_title());
		expect(GET).not.toHaveBeenCalled();
	});
});
