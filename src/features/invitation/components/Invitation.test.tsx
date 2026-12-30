import {
	focusManager,
	onlineManager,
	QueryClientProvider,
} from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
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
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatCents } from "#/features/order/lib/format";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { m } from "#/paraglide/messages";
import { Route as InvitationRoute } from "#/routes/tickets_.einladung";
import type { OpenInvitation } from "../types";
import { Invitation } from "./Invitation";

const { GET, POST, leaveFor, useBlocker } = vi.hoisted(() => ({
	GET: vi.fn(),
	POST: vi.fn(),
	leaveFor: vi.fn(),
	useBlocker: vi.fn(),
}));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));
vi.mock("#/features/order/lib/leaveFor", () => ({ leaveFor }));
vi.mock("@tanstack/react-router", async (importActual) => ({
	...(await importActual<typeof import("@tanstack/react-router")>()),
	useBlocker,
}));

const NOW = new Date("2027-02-01T12:00:00.000Z");
const TOKEN = "invitation-token";
const CREATED = {
	reference: "GS27-VERA02",
	accessToken: "order-token",
	status: "reserved",
	reservedUntil: "2027-02-01T12:30:00.000Z",
	totalCents: 4500,
	lines: [],
};
const PRODUCT: OpenInvitation["product"] = {
	name: { de: "Mittelgschaftler-Ticket", en: "Crew ticket" },
	description: { de: "Mit Essen", en: "Food included" },
	priceCents: 4500,
	vatRateBp: 700,
};
const INVITATION: OpenInvitation = {
	firstName: "Vera",
	lastName: "Visitor",
	product: PRODUCT,
	shift: {
		id: "s",
		name: { de: "Ausschank", en: "Serving drinks" },
		startsAt: "2027-08-13T16:00:00.000Z",
		endsAt: "2027-08-13T20:00:00.000Z",
	},
	expiresAt: "2027-03-01T17:00:00.000Z",
	transferDueDate: null,
};
const DATE = "15. März 2027";
const TRANSFER = { transferDueDate: "2027-03-15" };

function ok(data: unknown, status = 200) {
	return { data, response: new Response(null, { status }) };
}

function failed(status: number, errorCode: string, headers?: HeadersInit) {
	return {
		error: { errorCode },
		response: new Response(null, { status, headers }),
	};
}

/** What the API says of the invitation from now on. */
function apiSays(invitation: Partial<OpenInvitation> = {}) {
	GET.mockImplementation(async () => ok({ ...INVITATION, ...invitation }));
}

function costs(priceCents: number | null) {
	return { product: { ...PRODUCT, priceCents } };
}

const lost = () => new TypeError("Failed to fetch");

function page(client = getContext().queryClient) {
	return (
		<QueryClientProvider client={client}>
			<Invitation token={TOKEN} />
		</QueryClientProvider>
	);
}

const pass = (ms = 10) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open(client?: ReturnType<typeof getContext>["queryClient"]) {
	const view = render(page(client));
	await pass();
	return view;
}

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const text = () => document.body.textContent ?? "";
const button = (name: string) => screen.getByRole("button", { name });
const isDisabled = (name: string) => button(name).matches(":disabled");

async function click(name: string) {
	fireEvent.click(button(name));
	await pass();
}

const acceptTerms = () => fireEvent.click(screen.getByRole("checkbox"));

async function order(name = m.shop_submit()) {
	if (!screen.getByRole<HTMLInputElement>("checkbox").checked) acceptTerms();
	await click(name);
}

function ordered(expectedTotalCents: number) {
	return [
		"/invitation/order",
		{
			body: { token: TOKEN, termsAccepted: true, expectedTotalCents },
			signal: expect.any(AbortSignal),
		},
	] as const;
}

/** Whether the first text comes before the second on the page. */
function isBefore(first: string, second: string) {
	const at = text().indexOf(first);
	return at >= 0 && at < text().indexOf(second);
}

describe("Invitation", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: NOW });
		vi.clearAllMocks();
		GET.mockReset();
		POST.mockReset();
	});
	afterEach(() => {
		cleanup();
		focusManager.setFocused(undefined);
		onlineManager.setOnline(true);
		window.history.replaceState(null, "", "/");
		vi.useRealTimers();
	});

	it("leaves the invitation to the browser", () => {
		const html = renderToString(page());

		expect(html).toContain(m.state_loading());
		expect(html).not.toContain(TOKEN);
		expect(GET).not.toHaveBeenCalled();
	});

	it("shows what it's for, what it costs and until when", async () => {
		apiSays();
		await open();

		expect(GET).toHaveBeenCalledExactlyOnceWith("/invitation", {
			params: { query: { token: TOKEN } },
			signal: expect.any(AbortSignal),
		});
		expect(title()).toBe("Hallo Vera, du bist eingeladen");
		expect(text()).toContain("Mittelgschaftler-Ticket");
		expect(text()).toContain("Mit Essen");
		expect(text()).toContain("Vera Visitor");
		expect(text()).toContain("Ausschank");
		expect(text()).toContain("18:00–22:00");
		expect(text()).toContain("1. März 2027");
		expect(text()).toContain(formatCents(4500));
		// 7 % out of 45,00 €
		expect(text()).toContain(formatCents(294));
		expect(text()).toContain(m.invitation_order_replaced());
		expect(screen.queryByRole("alert")).toBeNull();
		expect(text()).not.toContain(TOKEN);
	});

	it("shows it in English under /en", async () => {
		window.history.replaceState(null, "", "/en/tickets/einladung");
		apiSays(TRANSFER);
		await open();

		expect(title()).toBe("Hi Vera, you're invited");
		expect(text()).toContain("Crew ticket");
		expect(text()).toContain("Serving drinks");
		expect(text()).toContain("waiting for your transfer until 15 March 2027");
		expect(button("Order with obligation to pay")).toBeDefined();
	});

	it("shows one without a shift or a description", async () => {
		apiSays({ shift: null, product: { ...PRODUCT, description: null } });
		await open();

		expect(screen.queryByText(m.ticket_shift())).toBeNull();
		expect(button(m.shop_submit())).toBeDefined();
	});

	describe("asks the API as rarely as it can", () => {
		it("not when the tab comes back, the connection does, or the page", async () => {
			apiSays();
			const { queryClient } = getContext();
			const { unmount } = await open(queryClient);
			focusManager.setFocused(false);
			await pass(60_000);
			focusManager.setFocused(true);
			await act(async () => onlineManager.setOnline(false));
			await act(async () => onlineManager.setOnline(true));
			await pass(60_000);
			unmount();
			await open(queryClient);

			expect(title()).toBe("Hallo Vera, du bist eingeladen");
			expect(GET).toHaveBeenCalledOnce();
		});

		it("nor by itself after a failure, or when the page comes back with it", async () => {
			GET.mockRejectedValue(lost());
			const { queryClient } = getContext();
			const { unmount } = await open(queryClient);
			expect(screen.getByRole("alert").textContent).toBe(m.error_network());
			focusManager.setFocused(false);
			focusManager.setFocused(true);
			await pass(10 * 60_000);
			unmount();
			await open(queryClient);
			expect(GET).toHaveBeenCalledOnce();

			apiSays();
			await click(m.invitation_check_again());
			expect(GET).toHaveBeenCalledTimes(2);
			expect(title()).toBe("Hallo Vera, du bist eingeladen");
		});

		it("and says how long a limit lasts", async () => {
			GET.mockResolvedValue(
				failed(429, "TOO_MANY_REQUESTS", { "Retry-After": "600" }),
			);
			await open();

			expect(screen.getByRole("alert").textContent).toBe(
				m.error_too_many_requests_wait({ minutes: 10 }),
			);
		});
	});

	it.each([
		"INVALID_TOKEN",
		"VALIDATION_FAILED",
	])("has one text for a dead link: %s", async (code) => {
		GET.mockResolvedValue(failed(400, code));
		await open();

		expect(title()).toBe(m.invalid_link_title());
		expect(text()).toContain(m.invitation_not_found_text());
		expect(screen.queryByRole("button")).toBeNull();
	});

	it("doesn't take a proxy's 404 for a dead link", async () => {
		GET.mockResolvedValue(failed(404, "<html>"));
		await open();

		expect(title()).toBe(m.invitation_page_title());
		expect(button(m.invitation_check_again())).toBeDefined();
	});

	it("offers nothing to order once it's sold out, until the invitee asks again", async () => {
		apiSays(costs(null));
		await open();
		expect(text()).toContain(m.invitation_nothing_to_order());
		expect(screen.queryByRole("checkbox")).toBeNull();
		expect(screen.queryByRole("button", { name: m.shop_submit() })).toBeNull();

		apiSays();
		await click(m.invitation_check_again());
		expect(button(m.shop_submit())).toBeDefined();
	});

	it("doesn't call the ticket sold out while the invitee's own order waits for a transfer", async () => {
		apiSays({ ...costs(null), ...TRANSFER });
		await open();

		expect(text()).toContain(m.invitation_transfer_waiting({ date: DATE }));
		expect(text()).not.toContain(m.invitation_nothing_to_order());
	});

	it.each([
		["with a ticket to order", {}],
		["with nothing to order", costs(null)],
	])("no longer leads to the bank details after a transfer's last day, %s", async (_, offer) => {
		apiSays({ ...offer, ...TRANSFER });
		// Still the 15th in Berlin
		vi.setSystemTime(new Date("2027-03-15T22:59:00.000Z"));
		await open();
		expect(text()).toContain(m.invitation_transfer_waiting({ date: DATE }));
		cleanup();

		vi.setSystemTime(new Date("2027-03-15T23:01:00.000Z"));
		await open();
		expect(text()).toContain(m.invitation_transfer_overdue({ date: DATE }));
		expect(text()).not.toContain("Bankdaten stehen in unserer Mail");
	});

	it("says before the button what becomes of a transfer", async () => {
		apiSays(TRANSFER);
		await open();

		const warning = screen.getByRole("alert").textContent ?? "";
		expect(warning).toContain(m.invitation_transfer_waiting({ date: DATE }));
		expect(warning).toContain(m.invitation_transfer_replaced());
		expect(isBefore(warning, m.shop_submit())).toBe(true);
	});

	describe("a free ticket", () => {
		it("doesn't speak of paying", async () => {
			apiSays(costs(0));
			await open();

			expect(text()).toContain(m.invitation_free());
			expect(text()).not.toMatch(/bezahl|zahlungspflicht|MwSt|€/i);
			expect(button(m.invitation_submit_free())).toBeDefined();
		});

		it("is ordered at €0", async () => {
			apiSays(costs(0));
			POST.mockResolvedValue(ok({ ...CREATED, status: "paid" }, 201));
			await open();
			await order(m.invitation_submit_free());

			expect(POST).toHaveBeenCalledExactlyOnceWith(...ordered(0));
			expect(leaveFor).toHaveBeenCalledOnce();
		});
	});

	describe("ordering", () => {
		it("needs the terms, and only a click on the button orders", async () => {
			apiSays();
			await open();
			await click(m.shop_submit());
			acceptTerms();
			const form = button(m.shop_submit()).closest("form") as HTMLFormElement;
			fireEvent.submit(form);
			await pass();

			expect(POST).not.toHaveBeenCalled();
		});

		it("sends one order, and leads to its page with a full page load", async () => {
			apiSays();
			POST.mockImplementation(async () => ok(CREATED, 201));
			await open();
			acceptTerms();
			const submit = button(m.shop_submit());
			act(() => {
				submit.click();
				submit.click();
			});
			await pass();

			expect(POST).toHaveBeenCalledExactlyOnceWith(...ordered(4500));
			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(
				"/bestellung?reference=GS27-VERA02&token=order-token",
			);
			expect(title()).toBe(m.invitation_placed_title());
			expect(document.body.innerHTML).not.toContain("order-token");
		});

		it("leads there again after coming back, and asks how the invitation stands before another order", async () => {
			apiSays();
			POST.mockResolvedValue(ok(CREATED, 201));
			await open();
			await order();
			await click(m.invitation_placed_continue());
			expect(leaveFor).toHaveBeenCalledTimes(2);
			expect(GET).toHaveBeenCalledOnce();

			// Paid by transfer on the order page
			let answer = () => {};
			GET.mockReturnValue(
				new Promise((resolve) => {
					answer = () => resolve(ok({ ...INVITATION, ...TRANSFER }));
				}),
			);
			await click(m.invitation_placed_back());
			expect(isDisabled(m.shop_submit())).toBe(true);
			answer();
			await pass();
			expect(isDisabled(m.shop_submit())).toBe(false);
			expect(screen.getByRole("alert").textContent).toContain(
				m.invitation_transfer_replaced(),
			);
			expect(POST).toHaveBeenCalledOnce();
		});

		it("holds the page until the answer is here, which has the order's token", async () => {
			apiSays();
			POST.mockReturnValue(new Promise(() => {}));
			await open();
			const isGuarded = () =>
				useBlocker.mock.lastCall?.[0].enableBeforeUnload();
			expect(isGuarded()).toBe(false);
			await order();

			expect(isGuarded()).toBe(true);
			expect(isDisabled(m.shop_submitting())).toBe(true);
		});

		it("never sends it again by itself, and says that trying again is safe", async () => {
			apiSays();
			POST.mockRejectedValue(lost());
			await open();
			await order();
			await pass(5 * 60_000);

			expect(POST).toHaveBeenCalledOnce();
			// Once more, for what became of the order before
			expect(GET).toHaveBeenCalledTimes(2);
			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_outcome_unknown(),
			);

			POST.mockResolvedValue(ok(CREATED, 201));
			await order();
			expect(POST).toHaveBeenCalledTimes(2);
			expect(leaveFor).toHaveBeenCalledOnce();
		});

		it("takes a 502 for a lost answer, since it can be a proxy's", async () => {
			apiSays();
			POST.mockResolvedValue(failed(502, "BAD_GATEWAY"));
			await open();
			await order();

			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_outcome_unknown(),
			);
		});

		it("warns of the old bank details when the lost order may have replaced them", async () => {
			apiSays(TRANSFER);
			POST.mockRejectedValue(lost());
			await open();
			// It got through: the new one is unpaid, and the transfer ended without a mail
			apiSays();
			await order();

			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_outcome_unknown_transfer(),
			);
			expect(text()).not.toContain(
				m.invitation_transfer_waiting({ date: DATE }),
			);

			// The next answer is lost as well
			await order();
			expect(POST).toHaveBeenCalledTimes(2);
			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_outcome_unknown_transfer(),
			);
		});

		it("warns of them as well while nobody can tell", async () => {
			apiSays(TRANSFER);
			POST.mockRejectedValue(lost());
			await open();
			GET.mockRejectedValue(lost());
			await order();

			expect(text()).toContain(m.invitation_outcome_unknown_transfer());
			expect(text()).toContain(m.invitation_error_stale());
		});

		it("doesn't speak of paying when a free one's answer is lost", async () => {
			apiSays(costs(0));
			POST.mockRejectedValue(lost());
			await open();
			await order(m.invitation_submit_free());

			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_outcome_unknown_free(),
			);
			expect(text()).not.toContain("bezahl");
		});

		it("shows the new price before it can be ordered at it", async () => {
			apiSays();
			POST.mockResolvedValueOnce(failed(409, "PRICE_CHANGED"));
			await open();
			apiSays(costs(5000));
			await order();

			expect(GET).toHaveBeenCalledTimes(2);
			expect(screen.getByRole("alert").textContent).toBe(
				m.shop_price_changed_to({
					from: formatCents(4500),
					to: formatCents(5000),
				}),
			);

			POST.mockResolvedValueOnce(ok(CREATED, 201));
			await order();
			expect(POST).toHaveBeenLastCalledWith(...ordered(5000));
		});

		it("doesn't order at the old price when the new one can't be loaded", async () => {
			apiSays();
			POST.mockResolvedValueOnce(failed(409, "PRICE_CHANGED"));
			await open();
			GET.mockRejectedValue(lost());
			await order();
			expect(text()).toContain(m.shop_price_changed());
			expect(text()).toContain(m.invitation_error_stale());
			expect(isDisabled(m.shop_submit())).toBe(true);

			apiSays(costs(5000));
			await click(m.invitation_check_again());
			expect(isDisabled(m.shop_submit())).toBe(false);
			expect(text()).not.toContain(m.invitation_error_stale());
		});

		it("says that it's sold out by now", async () => {
			apiSays();
			POST.mockResolvedValueOnce(failed(409, "SOLD_OUT"));
			await open();
			apiSays(costs(null));
			await order();

			expect(text()).toContain(m.invitation_nothing_to_order());
			expect(
				screen.queryByRole("button", { name: m.shop_submit() }),
			).toBeNull();
		});

		it("takes a refused link for a dead one", async () => {
			apiSays();
			POST.mockResolvedValue(failed(400, "INVALID_TOKEN"));
			await open();
			await order();

			expect(title()).toBe(m.invalid_link_title());
		});

		it("says that the order before is being paid, without asking again", async () => {
			apiSays();
			POST.mockResolvedValue(failed(409, "PAYMENT_UNDER_WAY"));
			await open();
			await order();

			expect(screen.getByRole("alert").textContent).toBe(
				m.invitation_refused_payment_under_way(),
			);
			expect(GET).toHaveBeenCalledOnce();
			expect(isDisabled(m.shop_submit())).toBe(false);
		});

		it("says that the link is dead by now, where the ticket may be in the mail already", async () => {
			apiSays(costs(0));
			POST.mockRejectedValueOnce(lost());
			await open();
			// It got through all the same
			GET.mockResolvedValue(failed(400, "INVALID_TOKEN"));
			await order(m.invitation_submit_free());

			expect(title()).toBe(m.invalid_link_title());
			expect(m.invitation_not_found_text()).toContain(
				"Hast du dein Ticket schon, kam es per Mail",
			);
		});
	});
});

describe("the invitation's route", () => {
	beforeEach(() => {
		GET.mockReset();
		apiSays();
	});
	afterEach(cleanup);

	async function openLink(search: string) {
		const root = createRootRoute();
		// As in the generated route tree
		const route = InvitationRoute.update({
			getParentRoute: () => root,
			id: "/tickets_/einladung",
			path: "/tickets/einladung",
		} as never);
		const router = createRouter({
			history: createMemoryHistory({
				initialEntries: [`/tickets/einladung${search}`],
			}),
			routeTree: root.addChildren([route]),
		});
		render(
			<QueryClientProvider client={getContext().queryClient}>
				<RouterProvider router={router as never} />
			</QueryClientProvider>,
		);
		await screen.findByRole("heading", { level: 1 });
	}

	it("shows the invitation of the link's token", async () => {
		await openLink(`?token=${TOKEN}`);
		await screen.findByText("Vera Visitor");
	});

	it.each([
		["without a token", ""],
		["with one that can't be ours", `?token=${"x".repeat(129)}`],
	])("asks the API nothing for a link %s", async (_, search) => {
		await openLink(search);

		expect(title()).toBe(m.invalid_link_title());
		expect(GET).not.toHaveBeenCalled();
	});
});
