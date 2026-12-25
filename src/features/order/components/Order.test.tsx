import {
	focusManager,
	onlineManager,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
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
import { m } from "#/paraglide/messages";
import type { OrderStatus } from "../types";
import { Order } from "./Order";

const { GET, POST, leaveFor } = vi.hoisted(() => ({
	GET: vi.fn(),
	POST: vi.fn(),
	leaveFor: vi.fn(),
}));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));
vi.mock("../lib/leaveFor", () => ({ leaveFor }));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children }: { to: string; children: ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

const NOW = Date.parse("2026-12-01T12:00:00Z");
const MINUTE = 60_000;
const access = { reference: "GS27-VERA02", token: "secret-token" };
const CHECKOUT = { checkoutUrl: "https://www.mollie.com/checkout/abc" };

/** How far the server's clock is ahead of the device's; null: its answers don't say. */
let serverAhead: number | null = 0;

function ok(data: unknown) {
	const headers =
		serverAhead === null
			? undefined
			: { Date: new Date(Date.now() + serverAhead).toUTCString() };
	return { data, response: new Response(null, { status: 200, headers }) };
}

function failed(status: number, errorCode: string, headers?: HeadersInit) {
	return {
		error: { errorCode },
		response: new Response(null, { status, headers }),
	};
}

/** What the API says from now on. */
function apiSays(order: Partial<OrderStatus>) {
	GET.mockImplementation(async () =>
		ok({
			status: "reserved",
			reservedUntil: new Date(NOW + 30 * MINUTE).toISOString(),
			totalCents: 4500,
			paymentStatus: null,
			refund: null,
			...order,
		}),
	);
}

const AWAITING = { status: "awaiting_payment" } as const;

function page(client = new QueryClient()) {
	return (
		<QueryClientProvider client={client}>
			<Order access={access} />
		</QueryClientProvider>
	);
}

function pass(ms = 10) {
	return act(() => vi.advanceTimersByTimeAsync(ms));
}

async function open() {
	render(
		page(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
	);
	await pass();
}

/** With a payment that's still open after the page has waited for news of it. */
async function openUnpaid() {
	apiSays({ ...AWAITING, paymentStatus: "open" });
	await open();
	await pass(15_000);
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

async function click(name: string) {
	fireEvent.click(button(name));
	await pass();
}

function isDisabled(name: string) {
	return button(name).hasAttribute("disabled");
}

/** The browser shows the page again, `persisted` as it was when it left. */
async function showAgain(persisted: boolean) {
	const event = new Event("pageshow");
	Object.defineProperty(event, "persisted", { value: persisted });
	window.dispatchEvent(event);
	await pass();
}

function posted(path: string) {
	return [path, expect.objectContaining({ body: access })] as const;
}

const title = () => screen.getByRole("heading", { level: 1 }).textContent;

describe("Order", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: NOW });
		vi.clearAllMocks();
		GET.mockReset();
		POST.mockReset();
		serverAhead = 0;
	});
	afterEach(() => {
		cleanup();
		focusManager.setFocused(undefined);
		onlineManager.setOnline(true);
		vi.useRealTimers();
	});

	it("leaves the status, and every time, to the browser", () => {
		const html = renderToString(page());

		expect(html).toContain(m.state_loading());
		expect(html).not.toContain(access.token);
		expect(GET).not.toHaveBeenCalled();
	});

	it("shows a reservation with its time left, and doesn't poll for it", async () => {
		apiSays({});
		await open();

		expect(title()).toBe(m.order_reserved_title());
		expect(screen.getByText(/45,00/)).toBeDefined();
		expect(screen.getByText(/13:30/)).toBeDefined();
		expect(screen.getByRole("timer").textContent).toContain("30:00");
		await pass(10 * MINUTE);
		expect(screen.getByRole("timer").textContent).toContain("20:00");
		expect(GET).toHaveBeenCalledTimes(1);
	});

	describe("time left", () => {
		it.each([
			["behind", 3 * 60 * MINUTE],
			["ahead", -3 * 60 * MINUTE],
		])("is right on a device whose clock is hours %s", async (_, ahead) => {
			serverAhead = ahead;
			apiSays({
				reservedUntil: new Date(NOW + ahead + 30 * MINUTE).toISOString(),
			});
			await open();

			expect(title()).toBe(m.order_reserved_title());
			expect(screen.getByRole("timer").textContent).toContain("30:00");
		});

		it("isn't shown, nor taken for over, when the server's clock isn't known", async () => {
			serverAhead = null;
			apiSays({ reservedUntil: new Date(NOW - MINUTE).toISOString() });
			await open();

			expect(screen.queryByRole("timer")).toBeNull();
			expect(button(m.order_pay())).toBeDefined();
		});

		it("asks again once it's over", async () => {
			apiSays({});
			await open();
			await pass(30 * MINUTE);

			expect(title()).toBe(m.order_checking_title());
			expect(screen.queryByRole("button")).toBeNull();

			apiSays({ status: "expired" });
			await pass(3_000);
			expect(title()).toBe(m.order_expired_title());
			expect(GET).toHaveBeenCalledTimes(2);
			expect(screen.getByRole("link", { name: m.order_again() })).toBeDefined();
		});

		it("asks before it calls an order expired that may be paid by now", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			await pass(30 * MINUTE);
			expect(title()).toBe(m.order_checking_title());

			// Meanwhile, on another device
			apiSays({ status: "paid", paymentStatus: "paid" });
			await pass(3_000);
			expect(title()).toBe(m.order_paid_title());
		});

		it("asks for an open payment too when it ends, though the polling had stopped", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			await pass(25 * MINUTE);
			const asked = GET.mock.calls.length;
			await pass(4 * MINUTE);
			expect(GET).toHaveBeenCalledTimes(asked);

			await pass(MINUTE);
			expect(title()).toBe(m.order_checking_title());
			await pass(3_000);
			expect(GET).toHaveBeenCalledTimes(asked + 1);
			expect(title()).toBe(m.order_late_title());
		});

		it("calls it expired once the API answered after its end", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			await pass(30 * MINUTE);
			await pass(3_000);

			expect(title()).toBe(m.order_expired_title());
			const asked = GET.mock.calls.length;
			await pass(30 * MINUTE);
			expect(GET).toHaveBeenCalledTimes(asked);
		});
	});

	describe("back from Mollie", () => {
		it("only checks the payment at first, and then lets the buyer act", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			expect(title()).toBe(m.order_payment_confirming_title());
			expect(screen.queryByRole("button")).toBeNull();
			await pass(14_000);
			expect(title()).toBe(m.order_payment_confirming_title());

			await pass(1_000);
			expect(title()).toBe(m.order_payment_open_title());
			expect(isDisabled(m.order_pay_continue())).toBe(false);
			expect(isDisabled(m.order_cancel())).toBe(false);
		});

		it("lets the buyer act too when the API stops answering meanwhile", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			GET.mockRejectedValue(new TypeError("Failed to fetch"));
			await pass(15_000);

			expect(title()).toBe(m.order_payment_open_title());
			expect(screen.getByRole("alert").textContent).toContain(
				m.order_error_stale(),
			);
		});

		it("polls until the API says paid, and says so no sooner", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			expect(title()).toBe(m.order_payment_confirming_title());

			apiSays({ ...AWAITING, paymentStatus: "pending" });
			await pass(3_000);
			expect(title()).toBe(m.order_payment_processing_title());

			apiSays({ status: "paid", paymentStatus: "paid" });
			await pass(3_000);
			expect(title()).toBe(m.order_paid_title());

			const asked = GET.mock.calls.length;
			await pass(30 * MINUTE);
			expect(GET).toHaveBeenCalledTimes(asked);
		});

		it("says what happens to the money when the order was cancelled meanwhile", async () => {
			apiSays({ status: "cancelled", paymentStatus: "open" });
			await open();
			expect(title()).toBe(m.order_cancelled_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_cancelled_open_text(),
			);

			apiSays({
				status: "cancelled",
				paymentStatus: "paid",
				refund: { reason: "order_cancelled", amountCents: 4500 },
			});
			await pass(3_000);
			expect(screen.getByRole("status").textContent).toContain("45,00");
		});

		it("doesn't take a payment whose money went back for a paid order", async () => {
			apiSays({ ...AWAITING, paymentStatus: "paid" });
			await open();

			expect(title()).toBe(m.order_payment_returned_title());
			expect(button(m.order_pay())).toBeDefined();
		});

		it("stops in the end, and starts over when asked to", async () => {
			apiSays({ status: "cancelled", paymentStatus: "open" });
			await open();
			// Past the end of its hold, which is nothing new to a cancelled order
			await pass(20 * MINUTE);
			await pass(40 * MINUTE);
			const asked = GET.mock.calls.length;
			expect(asked).toBeLessThan(40);
			expect(screen.getByText(m.order_checking_stopped())).toBeDefined();

			await pass(60 * MINUTE);
			expect(GET).toHaveBeenCalledTimes(asked);

			await click(m.order_check_again());
			expect(GET).toHaveBeenCalledTimes(asked + 1);
			expect(
				screen.queryByRole("button", { name: m.order_check_again() }),
			).toBeNull();
			await pass(3_000);
			expect(GET).toHaveBeenCalledTimes(asked + 2);
		});

		it("pauses in a hidden tab, and asks at once when it's back", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			focusManager.setFocused(false);
			await pass(5 * MINUTE);
			expect(GET).toHaveBeenCalledTimes(1);

			focusManager.setFocused(true);
			await pass();
			expect(GET).toHaveBeenCalledTimes(2);
		});

		it("keeps what it knows through a 429, and waits as long as that says", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			GET.mockResolvedValue(
				failed(429, "TOO_MANY_REQUESTS", { "Retry-After": "120" }),
			);
			await pass(3_000);
			expect(GET).toHaveBeenCalledTimes(2);
			expect(title()).toBe(m.order_payment_confirming_title());
			expect(screen.getByRole("alert").textContent).toContain(
				m.order_error_stale(),
			);

			focusManager.setFocused(false);
			focusManager.setFocused(true);
			onlineManager.setOnline(false);
			onlineManager.setOnline(true);
			await pass(119_000);
			expect(GET).toHaveBeenCalledTimes(2);
			apiSays({ status: "paid", paymentStatus: "paid" });
			await pass(2_000);
			expect(title()).toBe(m.order_paid_title());
		});

		it("asks again when the browser brings the old page back, and acts on the answer", async () => {
			apiSays({});
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			await click(m.order_pay());
			expect(screen.queryByRole("button", { name: m.order_pay() })).toBeNull();

			let answerNow = () => {};
			GET.mockImplementation(
				() =>
					new Promise((resolve) => {
						answerNow = () =>
							resolve(
								ok({
									...AWAITING,
									reservedUntil: new Date(NOW + 30 * MINUTE).toISOString(),
									totalCents: 4500,
									paymentStatus: "cancelled",
									refund: null,
								}),
							);
					}),
			);
			await showAgain(true);
			expect(isDisabled(m.order_cancel())).toBe(true);

			// The device's clock was fast, and has been set right since
			vi.setSystemTime(NOW - 60 * MINUTE);
			answerNow();
			await pass();
			expect(title()).toBe(m.order_payment_cancelled_title());
			expect(isDisabled(m.order_pay())).toBe(false);
			expect(isDisabled(m.order_cancel())).toBe(false);
		});

		it("doesn't ask twice when the page is loaded anew", async () => {
			apiSays({});
			await open();
			await showAgain(false);

			expect(GET).toHaveBeenCalledTimes(1);
		});
	});

	describe("paying", () => {
		it("starts one payment, however often it's clicked, and leaves for Mollie", async () => {
			apiSays({});
			POST.mockImplementation(async () => ok(CHECKOUT));
			await open();
			const pay = button(m.order_pay());
			act(() => {
				pay.click();
				pay.click();
			});
			await pass();

			expect(POST).toHaveBeenCalledExactlyOnceWith(...posted("/order/pay"));
			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(CHECKOUT.checkoutUrl);
			expect(
				screen
					.getByRole("link", { name: m.order_pay_leaving() })
					.getAttribute("href"),
			).toBe(CHECKOUT.checkoutUrl);
			expect(isDisabled(m.order_cancel())).toBe(true);
		});

		it("lets the buyer act again when this tab stayed and the payment came to nothing", async () => {
			POST.mockImplementation(async () => ok(CHECKOUT));
			await openUnpaid();
			await click(m.order_pay_continue());

			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await pass(3_000);
			expect(title()).toBe(m.order_payment_failed_title());
			expect(isDisabled(m.order_cancel())).toBe(false);
			await click(m.order_pay());
			expect(POST).toHaveBeenCalledTimes(2);
		});

		it("lets the buyer cancel after all when they stopped the way to Mollie", async () => {
			apiSays({});
			POST.mockImplementation(async () => ok(CHECKOUT));
			await open();
			await click(m.order_pay());
			expect(isDisabled(m.order_cancel())).toBe(true);

			apiSays({ ...AWAITING, paymentStatus: "open" });
			await pass(3_000);
			expect(title()).toBe(m.order_payment_open_title());
			expect(isDisabled(m.order_cancel())).toBe(false);
			expect(isDisabled(m.order_pay_continue())).toBe(false);
		});

		it("tries again after a failed payment", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			expect(title()).toBe(m.order_payment_failed_title());
			await click(m.order_pay());

			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(CHECKOUT.checkoutUrl);
		});

		it("waits for a payment that's under way, and polls for how it went", async () => {
			POST.mockResolvedValue(failed(409, "PAYMENT_UNDER_WAY"));
			await openUnpaid();
			await click(m.order_pay_continue());

			expect(title()).toBe(m.order_payment_processing_title());
			expect(screen.getByRole("alert").textContent).toBe(
				m.error_payment_under_way(),
			);
			expect(screen.queryByRole("button")).toBeNull();

			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await pass(3_000);
			expect(button(m.order_pay())).toBeDefined();
			expect(screen.queryByRole("alert")).toBeNull();

			// Another one, from another device
			apiSays({ ...AWAITING, paymentStatus: "open" });
			focusManager.setFocused(false);
			focusManager.setFocused(true);
			await pass();
			expect(title()).toBe(m.order_payment_open_title());
			expect(button(m.order_pay_continue())).toBeDefined();
		});

		it("asks after a refusal, and shows an order paid elsewhere as paid", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			apiSays({ status: "paid", paymentStatus: "paid" });
			POST.mockResolvedValue(failed(409, "CONFLICT"));
			await click(m.order_pay());

			expect(title()).toBe(m.order_paid_title());
			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("doesn't guess why it was refused while the status can't be read", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			GET.mockRejectedValue(new TypeError("Failed to fetch"));
			POST.mockResolvedValue(failed(409, "CONFLICT"));
			await click(m.order_pay());
			expect(title()).toBe(m.order_checking_title());

			await pass(60 * MINUTE);
			expect(title()).toBe(m.order_checking_title());
			apiSays({ status: "expired", paymentStatus: "failed" });
			await click(m.order_check_again());
			expect(title()).toBe(m.order_expired_title());
		});

		it("can be tried again when it was refused though the hold runs", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			POST.mockResolvedValue(failed(409, "CONFLICT"));
			await click(m.order_pay());

			expect(title()).toBe(m.order_payment_failed_title());
			expect(screen.getByRole("alert").textContent).toBe(m.error_conflict());
			expect(isDisabled(m.order_pay())).toBe(false);
		});

		it("fails right away offline, and isn't sent later", async () => {
			apiSays({});
			await open();
			onlineManager.setOnline(false);
			POST.mockRejectedValue(new TypeError("Failed to fetch"));
			await click(m.order_pay());
			expect(screen.getByRole("alert").textContent).toBe(m.error_network());

			onlineManager.setOnline(true);
			await pass(MINUTE);
			expect(POST).toHaveBeenCalledTimes(1);
			expect(leaveFor).not.toHaveBeenCalled();
		});

		it("takes a refusal for the end of the hold, even without the server's clock", async () => {
			serverAhead = null;
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			POST.mockResolvedValue(failed(409, "CONFLICT"));
			await open();
			await click(m.order_pay());

			expect(title()).toBe(m.order_expired_title());
			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("says so when Mollie can't be reached", async () => {
			apiSays({});
			POST.mockResolvedValue(failed(502, "BAD_GATEWAY"));
			await open();
			await click(m.order_pay());

			expect(screen.getByRole("alert").textContent).toBe(
				m.order_error_payment_service(),
			);
			expect(button(m.order_pay()).hasAttribute("disabled")).toBe(false);
		});

		it("names the wait after too many tries", async () => {
			apiSays({});
			POST.mockResolvedValue(
				failed(429, "TOO_MANY_REQUESTS", { "Retry-After": "61" }),
			);
			await open();
			await click(m.order_pay());

			expect(screen.getByRole("alert").textContent).toBe(
				m.error_too_many_requests_wait({ minutes: 2 }),
			);

			await pass(62_000);
			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	describe("cancelling", () => {
		it("asks first, and warns about Mollie's open page", async () => {
			POST.mockResolvedValue({ response: new Response(null, { status: 204 }) });
			await openUnpaid();
			await click(m.order_cancel());
			expect(POST).not.toHaveBeenCalled();
			expect(screen.getByText(m.order_cancel_open())).toBeDefined();

			apiSays({ status: "cancelled", paymentStatus: "open" });
			await click(m.order_cancel_submit());

			expect(POST).toHaveBeenCalledExactlyOnceWith(...posted("/order/cancel"));
			expect(title()).toBe(m.order_cancelled_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_cancelled_open_text(),
			);
		});

		it("warns about it without an open payment too, which another device may have started", async () => {
			apiSays({});
			await open();
			await click(m.order_cancel());

			expect(screen.getByText(m.order_cancel_open())).toBeDefined();
		});

		it("cancels once, however often it's clicked", async () => {
			apiSays({});
			POST.mockResolvedValue({ response: new Response(null, { status: 204 }) });
			await open();
			await click(m.order_cancel());
			const submit = button(m.order_cancel_submit());
			act(() => {
				submit.click();
				submit.click();
			});
			await pass();

			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("says that a payment is under way when that's why it can't", async () => {
			await openUnpaid();
			await click(m.order_cancel());
			apiSays({ ...AWAITING, paymentStatus: "pending" });
			POST.mockResolvedValue(failed(409, "PAYMENT_UNDER_WAY"));
			await click(m.order_cancel_submit());

			expect(title()).toBe(m.order_payment_processing_title());
			expect(screen.getByRole("alert").textContent).toBe(
				m.error_payment_under_way(),
			);
		});

		it("asks how the order stands when the answer got lost", async () => {
			apiSays({});
			POST.mockRejectedValue(new TypeError("Failed to fetch"));
			await open();
			await click(m.order_cancel());
			apiSays({ status: "cancelled" });
			await click(m.order_cancel_submit());

			expect(title()).toBe(m.order_cancelled_title());
			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	it.each([
		404, 400,
	])("says that the link is wrong for a %i", async (status) => {
		GET.mockResolvedValue(failed(status, "whatever"));
		await open();

		expect(title()).toBe(m.invalid_link_title());
		await pass(5 * MINUTE);
		expect(GET).toHaveBeenCalledTimes(1);
	});

	it("says that the link is wrong when a click finds no order", async () => {
		apiSays({});
		POST.mockResolvedValue(failed(404, "NOT_FOUND"));
		await open();
		await click(m.order_pay());

		expect(title()).toBe(m.invalid_link_title());
	});

	it("offers another try when the first answer fails", async () => {
		GET.mockRejectedValue(new TypeError("Failed to fetch"));
		await open();
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());

		apiSays({});
		await click(m.order_check_again());
		expect(title()).toBe(m.order_reserved_title());
	});

	it("names what goes back", async () => {
		apiSays({
			status: "expired",
			paymentStatus: "paid",
			refund: { reason: "sold_out", amountCents: 4500 },
		});
		await open();

		expect(screen.getByRole("status").textContent).toContain("45,00");
	});
});
