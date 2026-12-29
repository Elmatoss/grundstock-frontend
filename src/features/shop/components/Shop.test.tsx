import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatCents } from "#/features/order/lib/format";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import {
	BAR_SHIFT,
	cartOf,
	SERVER_TIME,
	SHUTTLE,
	shiftsWith,
	TICKET,
	TOILET_SHIFT,
} from "../fixtures";
import { EMPTY_SHOP, readShop } from "../lib/savedShop";
import type { OrderBody, ShopProduct, TeamShifts } from "../types";
import { ShopPage } from "./ShopPage";

const { GET, POST, leaveFor, useBlocker, solutions } = vi.hoisted(() => ({
	GET: vi.fn(),
	POST: vi.fn(),
	leaveFor: vi.fn(),
	useBlocker: vi.fn(),
	solutions: { count: 0, areSlow: false },
}));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));
vi.mock("#/features/order/lib/leaveFor", () => ({ leaveFor }));
vi.mock("@tanstack/react-router", () => ({ useBlocker }));
// Solves a new challenge each time it's mounted, if it's told to
vi.mock("#/features/account/components/AltchaWidget", () => ({
	AltchaWidget: ({
		onPayload,
		startsAtOnce,
	}: {
		onPayload: (payload: string) => void;
		startsAtOnce?: boolean;
	}) => {
		useEffect(() => {
			if (!startsAtOnce || solutions.areSlow) return;
			solutions.count += 1;
			onPayload(`solution ${solutions.count}`);
		}, [onPayload, startsAtOnce]);
		return null;
	},
}));

const ACCOUNT = {
	id: "a",
	email: "kim@example.org",
	firstName: "Kim",
	lastName: "Konto",
	locale: "de",
	role: "user",
};
const CREATED = {
	reference: "GS27-VERA02",
	accessToken: "secret-token",
	status: "reserved",
	reservedUntil: new Date(SERVER_TIME + 30 * 60_000).toISOString(),
	totalCents: 8000,
	lines: [],
};
const DEARER: ShopProduct = {
	...TICKET,
	prices: [{ priceCents: 10_000, available: null }],
};

/** What the API says from now on. */
const says: {
	products: ShopProduct[] | null;
	shifts: TeamShifts[] | null;
	account: typeof ACCOUNT | null;
	transferEndsAt: string | null;
} = { products: [], shifts: [], account: null, transferEndsAt: null };

function ok(data: unknown, status = 200) {
	const headers = { Date: new Date(SERVER_TIME).toUTCString() };
	return { data, response: new Response(null, { status, headers }) };
}

function failed(
	status: number,
	errorCode: string,
	paths: string[] = [],
	headers?: HeadersInit,
) {
	return {
		error: {
			errorCode,
			errors: paths.map((path) => ({ path, expected: "" })),
		},
		response: new Response(null, { status, headers }),
	};
}

const pass = (ms = 10) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open() {
	const { queryClient } = getContext();
	queryClient.setDefaultOptions({ queries: { retry: false } });
	const view = render(
		<QueryClientProvider client={queryClient}>
			<ShopPage />
		</QueryClientProvider>,
	);
	await pass();
	return view;
}

const button = (name: string) => screen.getByRole("button", { name });
const isDisabled = (name: string) => button(name).hasAttribute("disabled");

async function click(name: string) {
	fireEvent.click(button(name));
	await pass();
}

async function add(product: ShopProduct) {
	await click(m.shop_add_one({ name: product.name.de }));
}

/** The fields of one ticket or seat. */
function holder(product: ShopProduct, number: number) {
	return within(
		screen.getByRole("group", {
			name: m.shop_holder_title({ name: product.name.de, number }),
		}),
	);
}

function type(field: HTMLElement, value: string) {
	fireEvent.change(field, { target: { value } });
}

const shiftOf = (number: number) =>
	holder(TICKET, number).getByLabelText<HTMLSelectElement>(m.shop_shift());

function fillHolder(number: number, shiftId = BAR_SHIFT) {
	const fields = holder(TICKET, number);
	type(fields.getByLabelText(m.field_first_name()), `Vera${number}`);
	type(fields.getByLabelText(m.field_last_name()), "Beispiel");
	type(shiftOf(number), shiftId);
}

const buyerSection = () => {
	const heading = screen.getByRole("heading", { name: m.shop_buyer_title() });
	return within(heading.parentElement as HTMLElement);
};

function fillGuest() {
	const fields = buyerSection();
	type(fields.getByLabelText(m.field_first_name()), "Vera");
	type(fields.getByLabelText(m.field_last_name()), "Gast");
	type(fields.getByLabelText(m.field_email()), "vera@example.org");
}

/** The shop with a cart of tickets that only has to be ordered. */
async function openFilled({ tickets = 1 } = {}) {
	const view = await open();
	for (let number = 1; number <= tickets; number++) {
		await add(TICKET);
		fillHolder(number);
	}
	if (!says.account) fillGuest();
	fireEvent.click(screen.getByRole("checkbox"));
	await pass();
	return view;
}

const order = () => click(m.shop_submit());

function sent(call = 0) {
	return POST.mock.calls[call]?.[1].body as OrderBody;
}

const total = () =>
	screen.getByText(m.shop_summary_total()).nextElementSibling?.textContent;

const alerts = () =>
	screen.queryAllByRole("alert").map(({ textContent }) => textContent);

const blocker = () => useBlocker.mock.lastCall?.[0];

describe("Shop", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: SERVER_TIME });
		vi.clearAllMocks();
		sessionStorage.clear();
		solutions.areSlow = false;
		says.products = [TICKET, SHUTTLE];
		says.shifts = shiftsWith(3);
		says.account = null;
		says.transferEndsAt = null;
		GET.mockImplementation(async (path: string) => {
			if (path === "/account") {
				return says.account ? ok(says.account) : failed(401, "UNAUTHENTICATED");
			}
			if (path === "/edition/current") {
				if (!says.products) return failed(404, "NOT_FOUND");
				const headers = { Date: new Date().toUTCString() };
				return {
					data: { transferEndsAt: says.transferEndsAt },
					response: new Response(null, { headers }),
				};
			}
			const data = path === "/product" ? says.products : says.shifts;
			return data ? ok(data) : failed(404, "NOT_FOUND");
		});
		POST.mockReset();
		POST.mockResolvedValue(ok(CREATED, 201));
	});
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		focusManager.setFocused(undefined);
		overwriteGetLocale(() => "de");
		vi.useRealTimers();
	});

	it("leaves what's for sale to the browser", () => {
		const { queryClient } = getContext();
		const html = renderToString(
			<QueryClientProvider client={queryClient}>
				<ShopPage />
			</QueryClientProvider>,
		);
		expect(html).toContain(m.state_loading());
		expect(GET).not.toHaveBeenCalled();
	});

	it("names the payment methods before anything is in the cart", async () => {
		await open();
		expect(screen.getByText(m.shop_payment_methods_online())).toBeDefined();
		expect(screen.queryByText(m.shop_summary_title())).toBeNull();
	});

	it("names bank transfers only while the edition takes them", async () => {
		says.transferEndsAt = new Date(SERVER_TIME + 60_000).toISOString();
		await open();
		expect(m.shop_payment_methods()).toContain("Überweisung");
		expect(screen.getByText(m.shop_payment_methods())).toBeDefined();

		await pass(60_000);
		expect(screen.queryByText(m.shop_payment_methods())).toBeNull();
		expect(screen.getByText(m.shop_payment_methods_online())).toBeDefined();
	});

	describe("without anything to buy", () => {
		it.each<[string, ShopProduct[] | null, () => string]>([
			["no edition is published", null, m.shop_nothing_listed],
			["everything is gone", [{ ...TICKET, prices: [] }], m.shop_all_sold_out],
			[
				"every sale is over",
				[{ ...TICKET, saleEndsAt: "2027-01-31T12:00:00Z" }],
				m.shop_closed,
			],
		])("says so when %s", async (_, products, text) => {
			says.products = products;
			await open();
			expect(screen.getByText(text())).toBeDefined();
			expect(
				screen.queryByRole("button", {
					name: m.shop_add_one({ name: TICKET.name.de }),
				}),
			).toBeNull();
		});

		it("opens by itself when the sale starts", async () => {
			const start = SERVER_TIME + 60_000;
			says.products = [
				{ ...TICKET, saleStartsAt: new Date(start).toISOString() },
			];
			await open();
			expect(
				screen.queryByRole("button", {
					name: m.shop_add_one({ name: TICKET.name.de }),
				}),
			).toBeNull();

			GET.mockImplementation(async () => ({
				data: [TICKET],
				response: new Response(null, {
					headers: { Date: new Date(start + 1000).toUTCString() },
				}),
			}));
			await pass(66_000);
			expect(isDisabled(m.shop_add_one({ name: TICKET.name.de }))).toBe(false);
		});

		it("offers another try when the list doesn't load", async () => {
			GET.mockRejectedValueOnce(new TypeError("Failed to fetch"));
			await open();
			await click(m.shop_retry());
			expect(screen.getByText(TICKET.name.de)).toBeDefined();
		});
	});

	describe("the order", () => {
		it("sends the total the summary shows, across a price too", async () => {
			await openFilled({ tickets: 3 });
			expect(total()).toBe(formatCents(26_000));
			await order();

			expect(sent().expectedTotalCents).toBe(26_000);
			expect(sent().lines[0]?.holders).toHaveLength(3);
			expect(sent()).toMatchObject({
				email: "vera@example.org",
				firstName: "Vera",
				lastName: "Gast",
				locale: "de",
				termsAccepted: true,
			});
		});

		it("leaves for the order page, with the token nowhere in this one", async () => {
			const { container } = await openFilled();
			await order();

			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(
				"/bestellung?reference=GS27-VERA02&token=secret-token",
			);
			expect(container.innerHTML).not.toContain("secret-token");
		});

		it("leads to the reservation after coming back, and to another order", async () => {
			await openFilled();
			await order();

			expect(
				screen.queryByRole("button", { name: m.shop_submit() }),
			).toBeNull();
			await click(m.shop_placed_continue());
			expect(leaveFor).toHaveBeenCalledTimes(2);
			await click(m.shop_placed_again());
			await add(SHUTTLE);
			expect(total()).toBe(formatCents(1000));
			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("needs a new solution for another order", async () => {
			await openFilled();
			await order();
			solutions.areSlow = true;
			await click(m.shop_placed_again());
			await add(SHUTTLE);
			expect(isDisabled(m.shop_submit())).toBe(true);
		});

		it("is placed once, however often the button is clicked", async () => {
			await openFilled();
			const submit = button(m.shop_submit());
			act(() => {
				submit.click();
				submit.click();
			});
			fireEvent.click(submit);
			await pass();
			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("still leads to the order page when this one is gone before the answer", async () => {
			let answer: (value: unknown) => void = () => {};
			POST.mockReturnValue(
				new Promise((resolve) => {
					answer = resolve;
				}),
			);
			const { unmount } = await openFilled();
			await order();
			unmount();
			answer(ok(CREATED, 201));
			await pass();
			expect(leaveFor).toHaveBeenCalledTimes(1);
		});

		it("can't be changed while it's under way", async () => {
			POST.mockReturnValue(new Promise(() => {}));
			await openFilled();
			await order();
			expect(button(m.shop_submitting()).closest("fieldset")?.disabled).toBe(
				true,
			);
		});

		it("needs the terms accepted, which nothing ticks beforehand", async () => {
			await openFilled();
			const terms = screen.getByRole<HTMLInputElement>("checkbox");
			fireEvent.click(terms);
			expect(terms.checked).toBe(false);
			await order();
			expect(POST).not.toHaveBeenCalled();
		});

		it("needs a shift for a ticket, and asks for none for a seat", async () => {
			await open();
			await add(TICKET);
			await add(SHUTTLE);
			fillHolder(1, "");
			fillGuest();
			fireEvent.click(screen.getByRole("checkbox"));
			expect(holder(SHUTTLE, 1).queryByLabelText(m.shop_shift())).toBeNull();
			await order();
			expect(POST).not.toHaveBeenCalled();

			type(shiftOf(1), TOILET_SHIFT);
			await order();
			expect(sent().lines.map(({ holders }) => holders[0])).toEqual([
				{ firstName: "Vera1", lastName: "Beispiel", shiftId: TOILET_SHIFT },
				// The seat's name follows the buyer's
				{ firstName: "Vera", lastName: "Gast" },
			]);
		});

		it("isn't placed by Enter in a field", async () => {
			await openFilled();
			const form = button(m.shop_submit()).closest("form");
			expect(form?.querySelector("[type=submit], button:not([type])")).toBe(
				null,
			);
		});

		it("comes with its summary right above the button", async () => {
			await openFilled();
			const summary = screen
				.getByRole("heading", { name: m.shop_summary_title() })
				.closest("section");
			expect(summary?.nextElementSibling).toBe(button(m.shop_submit()));
			expect(summary?.textContent).toContain(m.shop_summary_final());
			expect(summary?.textContent).toContain("Vera1 Beispiel");
		});
	});

	it("sells in English too, and leads to the English order page", async () => {
		overwriteGetLocale(() => "en");
		await open();
		await click(m.shop_add_one({ name: SHUTTLE.name.en }));
		fillGuest();
		fireEvent.click(screen.getByRole("checkbox"));
		await click("Order with obligation to pay");

		expect(sent().locale).toBe("en");
		expect(leaveFor.mock.lastCall?.[0]).toMatch(/^\/en\/bestellung\?/);
	});

	describe("who orders", () => {
		it("is the account while signed in, without a guest's fields", async () => {
			says.account = ACCOUNT;
			await openFilled();
			expect(
				screen.queryByLabelText(m.field_email(), { exact: true }),
			).toBeNull();
			await order();
			expect(sent()).not.toHaveProperty("email");
			expect(sent()).not.toHaveProperty("locale");
		});

		it("waits until that's known", async () => {
			const answer = GET.getMockImplementation();
			GET.mockImplementation((path: string) =>
				path === "/account" ? new Promise(() => {}) : answer?.(path),
			);
			says.account = ACCOUNT; // openFilled() finds no guest's fields to fill
			await openFilled();
			expect(isDisabled(m.shop_submit())).toBe(true);
		});

		it("gives way to the account when another tab has signed in", async () => {
			await openFilled();
			says.account = ACCOUNT;
			POST.mockResolvedValueOnce(
				failed(400, "VALIDATION_FAILED", [
					"email",
					"firstName",
					"lastName",
					"locale",
				]),
			);
			await order();

			expect(alerts()).toEqual([m.shop_refused_signed_in()]);
			expect(screen.getByText(/kim@example\.org/)).toBeDefined();
			await order();
			expect(sent(1)).not.toHaveProperty("email");
			expect(sent(1).lines).toEqual(sent(0).lines);
		});

		it("isn't an account the page doesn't show", async () => {
			says.account = ACCOUNT;
			await openFilled();
			says.account = { ...ACCOUNT, id: "b", email: "toni@example.org" };
			await order();

			expect(POST).not.toHaveBeenCalled();
			expect(alerts()).toEqual([m.shop_refused_other_account()]);
			expect(screen.getByText(/toni@example\.org/)).toBeDefined();
			await order();
			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("says that nothing is ordered when the account can't be checked", async () => {
			says.account = ACCOUNT;
			await openFilled();
			GET.mockRejectedValueOnce(new TypeError("Failed to fetch"));
			await order();
			expect(POST).not.toHaveBeenCalled();
			expect(alerts()).toEqual([m.error_network()]);
		});

		it("offers another try when the account doesn't load", async () => {
			const answer = GET.getMockImplementation() as (path: string) => unknown;
			let hasFailed = false;
			GET.mockImplementation(async (path: string) => {
				if (path !== "/account" || hasFailed) return answer(path);
				hasFailed = true;
				throw new TypeError("Failed to fetch");
			});
			await open();
			await add(SHUTTLE);
			await click(m.shop_retry());
			expect(buyerSection().getByLabelText(m.field_first_name())).toBeDefined();
		});

		it("asks for a guest's fields when the session has ended, and keeps the cart", async () => {
			says.account = ACCOUNT;
			await openFilled();
			says.account = null;
			await order();

			expect(POST).not.toHaveBeenCalled();
			expect(alerts()).toEqual([m.shop_refused_signed_out()]);
			fillGuest();
			await order();
			expect(sent().email).toBe("vera@example.org");
			expect(sent().lines).toHaveLength(1);
		});

		it("asks for them as well when it ends between the check and the order", async () => {
			says.account = ACCOUNT;
			await openFilled();
			POST.mockImplementationOnce(async () => {
				says.account = null;
				return failed(401, "UNAUTHENTICATED");
			});
			await order();

			expect(alerts()).toEqual([m.shop_refused_signed_out()]);
			fillGuest();
			await order();
			expect(sent(1).email).toBe("vera@example.org");
			expect(sent(1).lines).toEqual(sent(0).lines);
		});

		it("notices on coming back to the tab that another one signed in", async () => {
			await openFilled();
			says.account = ACCOUNT;
			focusManager.setFocused(false);
			focusManager.setFocused(true);
			await pass();
			expect(screen.getByText(/kim@example\.org/)).toBeDefined();
		});
	});

	describe("a refusal", () => {
		it("PRICE_CHANGED shows both totals, and the next click agrees to the new one", async () => {
			await openFilled();
			says.products = [DEARER, SHUTTLE];
			POST.mockResolvedValueOnce(failed(409, "PRICE_CHANGED"));
			await order();

			const from = formatCents(8000);
			const to = formatCents(10_000);
			expect(alerts()).toEqual([m.shop_price_changed_to({ from, to })]);
			expect(total()).toBe(to);
			expect(POST).toHaveBeenCalledTimes(1);
			await order();
			expect(sent(1).expectedTotalCents).toBe(10_000);
		});

		it("PRICE_CHANGED keeps the button off until the new prices are here", async () => {
			await openFilled();
			POST.mockResolvedValueOnce(failed(409, "PRICE_CHANGED"));
			const answer = GET.getMockImplementation();
			GET.mockImplementation((path: string) =>
				path === "/product" ? new Promise(() => {}) : answer?.(path),
			);
			await order();
			expect(alerts()).toEqual([m.shop_price_changed()]);
			expect(isDisabled(m.shop_submit())).toBe(true);
		});

		it("SALE_CLOSED marks the line and blocks the order until it's removed", async () => {
			await openFilled();
			await add(SHUTTLE);
			says.products = [TICKET];
			POST.mockResolvedValueOnce(failed(409, "SALE_CLOSED", ["lines[1]"]));
			await order();

			expect(alerts()).toEqual([
				expect.stringContaining(m.shop_line_not_on_sale()),
				m.shop_refused_sale_closed(),
			]);
			expect(alerts()[0]).toContain(SHUTTLE.name.de);
			expect(isDisabled(m.shop_submit())).toBe(true);

			await click(m.shop_line_remove());
			expect(alerts()).toEqual([]);
			await order();
			expect(sent(1).lines.map(({ productId }) => productId)).toEqual([
				TICKET.id,
			]);
		});

		it("SOLD_OUT says how many are left, and the buyer picks who goes", async () => {
			await openFilled({ tickets: 3 });
			says.products = [
				{ ...TICKET, prices: [{ priceCents: 10_000, available: 2 }] },
			];
			POST.mockResolvedValueOnce(failed(409, "SOLD_OUT", ["lines[0]"]));
			await order();

			expect(alerts()[0]).toContain(m.shop_line_too_many({ max: 2, count: 1 }));
			expect(holder(TICKET, 3)).toBeDefined();
			await click(
				m.shop_holder_remove_label({ name: TICKET.name.de, number: 1 }),
			);
			// Two were 160 € before
			expect(alerts()).toEqual([
				m.shop_price_changed_to({
					from: formatCents(16_000),
					to: formatCents(20_000),
				}),
			]);
			await order();
			expect(
				sent(1).lines[0]?.holders.map(({ firstName }) => firstName),
			).toEqual(["Vera2", "Vera3"]);
			expect(sent(1).expectedTotalCents).toBe(20_000);
		});

		it("SOLD_OUT for a shift clears that holder's shift only", async () => {
			await openFilled({ tickets: 2 });
			POST.mockResolvedValueOnce(
				failed(409, "SOLD_OUT", ["lines[0].holders[1].shiftId"]),
			);
			says.shifts = shiftsWith(1);
			await order();

			expect(shiftOf(1).value).toBe(BAR_SHIFT);
			expect(shiftOf(1).getAttribute("aria-invalid")).toBeNull();
			expect(shiftOf(2).value).toBe("");
			expect(shiftOf(2).getAttribute("aria-invalid")).toBe("true");
			await order();
			expect(POST).toHaveBeenCalledTimes(1);

			type(shiftOf(2), TOILET_SHIFT);
			await order();
			expect(sent(1).lines[0]?.holders.map(({ shiftId }) => shiftId)).toEqual([
				BAR_SHIFT,
				TOILET_SHIFT,
			]);
		});

		it("VALIDATION_FAILED shows at the holder it's about until that's changed", async () => {
			await openFilled({ tickets: 2 });
			POST.mockResolvedValueOnce(
				failed(400, "VALIDATION_FAILED", ["lines[0].holders[1].email"]),
			);
			await order();

			const email = (number: number) =>
				holder(TICKET, number).getByLabelText(m.shop_holder_email());
			expect(alerts()).toEqual([m.shop_refused_validation()]);
			expect(email(1).getAttribute("aria-invalid")).toBeNull();
			expect(email(2).getAttribute("aria-invalid")).toBe("true");

			type(email(2), "kim@example.org");
			expect(email(2).getAttribute("aria-invalid")).toBeNull();
			expect(alerts()).toEqual([]);
		});

		it("VALIDATION_FAILED at a seat goes with the buyer's name it follows", async () => {
			await openFilled();
			await add(SHUTTLE);
			POST.mockResolvedValueOnce(
				failed(400, "VALIDATION_FAILED", [
					"firstName",
					"lines[1].holders[0].firstName",
				]),
			);
			await order();
			const seat = holder(SHUTTLE, 1).getByLabelText(m.field_first_name());
			expect(seat.getAttribute("aria-invalid")).toBe("true");

			type(buyerSection().getByLabelText(m.field_first_name()), "Toni");
			expect(seat.getAttribute("aria-invalid")).toBeNull();
			expect(alerts()).toEqual([]);
		});

		it.each<[string, unknown, () => string]>([
			["ALTCHA_FAILED", failed(403, "ALTCHA_FAILED"), m.shop_refused_altcha],
			[
				"TOO_MANY_REQUESTS",
				failed(429, "TOO_MANY_REQUESTS", [], { "Retry-After": "120" }),
				() => m.error_too_many_requests_wait({ minutes: 2 }),
			],
			["INTERNAL", failed(500, "INTERNAL"), m.shop_outcome_unknown],
			["BAD_GATEWAY", failed(502, "BAD_GATEWAY"), m.shop_outcome_unknown],
		])("%s keeps the cart and solves a new challenge", async (_, answer, text) => {
			await openFilled();
			POST.mockResolvedValueOnce(answer);
			await order();

			expect(alerts()).toEqual([text()]);
			expect(document.activeElement?.textContent).toBe(text());
			await order();
			expect(sent(1).altcha).not.toBe(sent(0).altcha);
			expect(sent(1).lines).toEqual(sent(0).lines);
		});

		it.each([
			["a timeout", new DOMException("", "TimeoutError")],
			["a lost connection", new TypeError("Failed to fetch")],
		])("doesn't send the order again by itself after %s", async (_, error) => {
			await openFilled();
			POST.mockRejectedValueOnce(error);
			await order();
			await pass(60_000);

			expect(alerts()).toEqual([m.shop_outcome_unknown()]);
			expect(POST).toHaveBeenCalledTimes(1);
			expect(isDisabled(m.shop_submit())).toBe(false);
		});
	});

	describe("news from the list", () => {
		async function openFilledWithoutShifts() {
			await open();
			await add(TICKET);
			fillGuest();
			await pass();
		}

		async function comeBack() {
			focusManager.setFocused(false);
			focusManager.setFocused(true);
			await pass();
		}

		it("says so when the total changes without the buyer's doing", async () => {
			await openFilled();
			says.products = [DEARER];
			await comeBack();
			expect(alerts()).toEqual([
				m.shop_price_changed_to({
					from: formatCents(8000),
					to: formatCents(10_000),
				}),
			]);
			await order();
			expect(sent().expectedTotalCents).toBe(10_000);
		});

		it("says nothing when the buyer changed it", async () => {
			await openFilled();
			await add(SHUTTLE);
			expect(total()).toBe(formatCents(9000));
			expect(alerts()).toEqual([]);
		});

		it("asks for another shift when the one picked is full by now", async () => {
			await openFilled();
			says.shifts = shiftsWith(0);
			await comeBack();
			expect(shiftOf(1).value).toBe("");
			expect(holder(TICKET, 1).getByText(m.shop_shift_taken())).toBeDefined();
			expect(isDisabled(m.shop_submit())).toBe(true);
		});

		it("asks for a shift once the product needs one, and no longer when it doesn't", async () => {
			says.products = [{ ...TICKET, shiftRequirement: "none" }];
			await open();
			await add(TICKET);
			const shift = () => holder(TICKET, 1).queryByLabelText(m.shop_shift());
			expect(shift()).toBeNull();
			says.products = [TICKET];
			await comeBack();
			expect(shift()).not.toBeNull();
			says.products = [{ ...TICKET, shiftRequirement: "none" }];
			await comeBack();
			expect(shift()).toBeNull();
		});

		it("offers another try when the shifts don't load", async () => {
			says.shifts = null;
			await openFilledWithoutShifts();
			expect(alerts()[0]).toContain(m.shop_shifts_error());
			expect(isDisabled(m.shop_submit())).toBe(true);
			says.shifts = shiftsWith(1);
			await click(m.shop_retry());
			expect(alerts()).toEqual([]);
			expect(isDisabled(m.shop_submit())).toBe(false);
		});

		it("offers a shift's last place to one holder only", async () => {
			says.shifts = shiftsWith(1);
			await open();
			await add(TICKET);
			await add(TICKET);
			type(shiftOf(1), BAR_SHIFT);
			const barFor = (number: number) =>
				[...shiftOf(number).options].find(({ value }) => value === BAR_SHIFT);
			expect(barFor(1)?.disabled).toBe(false);
			expect(barFor(2)?.disabled).toBe(true);
		});
	});

	describe("what the tab keeps", () => {
		/** The page loaded anew. */
		async function reload() {
			cleanup();
			getContext().queryClient.clear();
			return open();
		}
		/** The page as it was, which Back can bring up without loading it. */
		const restore = () =>
			act(async () => {
				window.dispatchEvent(
					Object.assign(new Event("pageshow"), { persisted: true }),
				);
			});
		const accept = () => fireEvent.click(screen.getByRole("checkbox"));

		it("is the cart with its names and shifts, but not the consent", async () => {
			await openFilled({ tickets: 2 });
			await add(SHUTTLE);
			await reload();

			expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(
				false,
			);
			await order();
			expect(POST).not.toHaveBeenCalled();
			accept();
			await order();
			expect(sent()).toMatchObject({
				email: "vera@example.org",
				expectedTotalCents: 17_000,
				lines: [
					{
						productId: TICKET.id,
						holders: [
							{ firstName: "Vera1", shiftId: BAR_SHIFT },
							{ firstName: "Vera2", shiftId: BAR_SHIFT },
						],
					},
					{ productId: SHUTTLE.id, holders: [{ firstName: "Vera" }] },
				],
			});
		});

		it("is held against what's for sale and free by now", async () => {
			await openFilled();
			await add(SHUTTLE);
			says.products = [DEARER];
			says.shifts = shiftsWith(0);
			await reload();

			expect(screen.getByText(m.shop_line_not_on_sale())).toBeDefined();
			expect(screen.getByText(m.shop_shift_taken())).toBeDefined();
			await click(m.shop_line_remove());
			expect(total()).toBe(formatCents(10_000));
			expect(isDisabled(m.shop_submit())).toBe(true);
		});

		it("doesn't call a cart unavailable before the list is here", async () => {
			await openFilled();
			GET.mockImplementation(() => new Promise(() => {}));
			await reload();
			expect(screen.getByText(m.state_loading())).toBeDefined();
			expect(screen.queryByText(m.shop_line_not_on_sale())).toBeNull();
			expect(screen.queryByText(m.shop_summary_title())).toBeNull();
		});

		it("goes with the server's page, which knows none of it", async () => {
			const { queryClient } = getContext();
			const page = (
				<QueryClientProvider client={queryClient}>
					<ShopPage />
				</QueryClientProvider>
			);
			const container = document.body.appendChild(
				document.createElement("div"),
			);
			container.innerHTML = renderToString(page);
			sessionStorage.setItem(
				"gs_shop",
				JSON.stringify({
					cart: cartOf({ product: TICKET, shiftIds: [BAR_SHIFT] }),
					guest: { firstName: "", lastName: "", email: "" },
					orders: [{ reference: "GS27-VERA02", token: "secret-token" }],
				}),
			);

			const onRecoverableError = vi.fn();
			render(page, { container, hydrate: true, onRecoverableError });
			await pass();
			expect(onRecoverableError).not.toHaveBeenCalled();
			expect(total()).toBe(formatCents(8000));
			expect(
				button(m.shop_orders_open({ reference: "GS27-VERA02" })),
			).toBeDefined();
		});

		it("is the way to an order, not its cart, once it's placed", async () => {
			const { container } = await openFilled();
			await order();
			expect(container.innerHTML).not.toContain("secret-token");
			const page = await reload();

			expect(screen.queryByText(m.shop_summary_title())).toBeNull();
			expect(page.container.innerHTML).not.toContain("secret-token");
			leaveFor.mockClear();
			await click(m.shop_orders_open({ reference: "GS27-VERA02" }));
			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(
				"/bestellung?reference=GS27-VERA02&token=secret-token",
			);
		});

		it("is what another page has saved since, once Back brings this one up", async () => {
			await openFilled();
			const orders = [{ reference: "GS27-VERA02", token: "secret-token" }];
			sessionStorage.setItem(
				"gs_shop",
				JSON.stringify({ ...EMPTY_SHOP, orders }),
			);
			await restore();
			expect(screen.queryByText(m.shop_summary_title())).toBeNull();
			expect(
				button(m.shop_orders_open({ reference: "GS27-VERA02" })),
			).toBeDefined();

			await add(SHUTTLE);
			expect(readShop()?.orders).toEqual(orders);
		});

		it("is still the way to an order when its cart can't be read", async () => {
			const orders = [{ reference: "GS27-VERA02", token: "secret-token" }];
			const cart = cartOf({ product: TICKET, shiftIds: [BAR_SHIFT] });
			const lines = cart.lines.map((line) => ({
				...line,
				product: { ...line.product, kind: "a new one" },
			}));
			sessionStorage.setItem(
				"gs_shop",
				JSON.stringify({ ...EMPTY_SHOP, cart: { ...cart, lines }, orders }),
			);
			await open();
			await add(SHUTTLE);
			await reload();
			expect(
				button(m.shop_orders_open({ reference: "GS27-VERA02" })),
			).toBeDefined();
		});

		it("leads to each of several orders", async () => {
			await openFilled();
			await order();
			await click(m.shop_placed_again());
			await add(SHUTTLE);
			accept();
			POST.mockResolvedValue(ok({ ...CREATED, reference: "GS27-NEXT03" }, 201));
			await order();
			expect(sent(1).altcha).not.toBe(sent(0).altcha);
			await reload();
			for (const reference of ["GS27-VERA02", "GS27-NEXT03"]) {
				expect(button(m.shop_orders_open({ reference }))).toBeDefined();
			}
		});

		it("keeps the page from leaving only while an order is under way", async () => {
			let answer: (value: unknown) => void = () => {};
			POST.mockReturnValue(
				new Promise((resolve) => {
					answer = resolve;
				}),
			);
			await openFilled();
			const holds = () => blocker().enableBeforeUnload();
			expect(holds()).toBe(false);
			await order();
			expect(holds()).toBe(true);

			let heldOnTheWay: boolean | undefined;
			leaveFor.mockImplementationOnce(() => {
				heldOnTheWay = holds();
			});
			answer(ok(CREATED, 201));
			await pass();
			expect(heldOnTheWay).toBe(false);
		});

		it("lets the buyer sign in and come back", async () => {
			await openFilled();
			const login = screen.getByRole("link", { name: m.nav_login() });
			expect(login.getAttribute("target")).toBeNull();
			expect(login.getAttribute("href")).toContain("redirect=%2Ftickets");
			says.account = ACCOUNT;
			await reload();
			accept();
			await order();
			expect(sent().email).toBeUndefined();
			expect(sent().lines[0]?.holders).toHaveLength(1);
		});

		it.each([
			["another version's", '{"cart":{"lines":[{"id":"1"}]}}'],
			["broken", "{"],
		])("doesn't matter when it's %s", async (_, saved) => {
			sessionStorage.setItem("gs_shop", saved);
			await openFilled();
			await order();
			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("may be forbidden by the browser", async () => {
			const forbid = () => {
				throw new DOMException("denied", "SecurityError");
			};
			vi.spyOn(Storage.prototype, "getItem").mockImplementation(forbid);
			vi.spyOn(Storage.prototype, "setItem").mockImplementation(forbid);
			await openFilled();
			await restore();
			await order();
			expect(leaveFor).toHaveBeenCalledTimes(1);
		});
	});
});
