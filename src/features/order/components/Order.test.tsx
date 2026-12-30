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
import { formatCents } from "../lib/format";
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
			transferDueDate: null,
			refund: null,
			transferOffered: false,
			byInvitation: false,
			...order,
		}),
	);
}

function statusReads() {
	return GET.mock.calls.filter(([path]) => path === "/order/status").length;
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

function posted(path: string, more = {}) {
	return [
		path,
		expect.objectContaining({ body: { ...access, ...more } }),
	] as const;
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
		expect(statusReads()).toBe(1);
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
			expect(statusReads()).toBe(2);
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
			const asked = statusReads();
			await pass(4 * MINUTE);
			expect(statusReads()).toBe(asked);

			await pass(MINUTE);
			expect(title()).toBe(m.order_checking_title());
			await pass(3_000);
			expect(statusReads()).toBe(asked + 1);
			expect(title()).toBe(m.order_late_title());
		});

		it("calls it expired once the API answered after its end", async () => {
			apiSays({ ...AWAITING, paymentStatus: "failed" });
			await open();
			await pass(30 * MINUTE);
			await pass(3_000);

			expect(title()).toBe(m.order_expired_title());
			const asked = statusReads();
			await pass(30 * MINUTE);
			expect(statusReads()).toBe(asked);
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

			const asked = statusReads();
			await pass(30 * MINUTE);
			expect(statusReads()).toBe(asked);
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
			const asked = statusReads();
			expect(asked).toBeLessThan(40);
			expect(screen.getByText(m.order_checking_stopped())).toBeDefined();

			await pass(60 * MINUTE);
			expect(statusReads()).toBe(asked);

			await click(m.order_check_again());
			expect(statusReads()).toBe(asked + 1);
			expect(
				screen.queryByRole("button", { name: m.order_check_again() }),
			).toBeNull();
			await pass(3_000);
			expect(statusReads()).toBe(asked + 2);
		});

		it("pauses in a hidden tab, and asks at once when it's back", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			focusManager.setFocused(false);
			await pass(5 * MINUTE);
			expect(statusReads()).toBe(1);

			focusManager.setFocused(true);
			await pass();
			expect(statusReads()).toBe(2);
		});

		it("keeps what it knows through a 429, and waits as long as that says", async () => {
			apiSays({ ...AWAITING, paymentStatus: "open" });
			await open();
			GET.mockResolvedValue(
				failed(429, "TOO_MANY_REQUESTS", { "Retry-After": "120" }),
			);
			await pass(3_000);
			expect(statusReads()).toBe(2);
			expect(title()).toBe(m.order_payment_confirming_title());
			expect(screen.getByRole("alert").textContent).toContain(
				m.order_error_stale(),
			);

			focusManager.setFocused(false);
			focusManager.setFocused(true);
			onlineManager.setOnline(false);
			onlineManager.setOnline(true);
			await pass(119_000);
			expect(statusReads()).toBe(2);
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
									transferDueDate: null,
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

			expect(statusReads()).toBe(1);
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

			expect(POST).toHaveBeenCalledExactlyOnceWith(
				...posted("/order/pay", { method: "online" }),
			);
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

	describe("the choice of a transfer", () => {
		const DAY = 24 * 60 * MINUTE;
		const radio = (name: string) =>
			screen.getByRole<HTMLInputElement>("radio", { name });
		const hasChoice = () => screen.queryAllByRole("radio").length > 0;

		async function pickTransfer() {
			fireEvent.click(radio(m.order_method_transfer()));
			await pass();
		}

		it("is offered next to paying online, which is picked at first", async () => {
			apiSays({ transferOffered: true });
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			expect(radio(m.order_method_online()).checked).toBe(true);
			expect(radio(m.order_method_transfer()).checked).toBe(false);

			await pickTransfer();
			expect(screen.queryByRole("button", { name: m.order_pay() })).toBeNull();
			await click(m.order_pay_transfer());

			expect(POST).toHaveBeenCalledExactlyOnceWith(
				...posted("/order/pay", { method: "transfer" }),
			);
			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(CHECKOUT.checkoutUrl);
			expect(radio(m.order_method_online()).matches(":disabled")).toBe(true);
		});

		it("starts one transfer, however often it's clicked", async () => {
			apiSays({ transferOffered: true });
			POST.mockImplementation(async () => ok(CHECKOUT));
			await open();
			await pickTransfer();
			const pay = button(m.order_pay_transfer());
			act(() => {
				pay.click();
				pay.click();
			});
			await pass();

			expect(POST).toHaveBeenCalledTimes(1);
		});

		it("comes again after a failed payment", async () => {
			apiSays({
				...AWAITING,
				paymentStatus: "failed",
				transferOffered: true,
			});
			await open();

			expect(hasChoice()).toBe(true);
		});

		it("isn't offered when the API doesn't offer it", async () => {
			apiSays({});
			await open();

			expect(hasChoice()).toBe(false);
			expect(isDisabled(m.order_pay())).toBe(false);
		});

		it("goes once the API stops offering it, and leaves paying online", async () => {
			apiSays({ transferOffered: true });
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			await pickTransfer();

			apiSays({ transferOffered: false });
			await showAgain(true);
			expect(hasChoice()).toBe(false);
			await click(m.order_pay());
			expect(POST).toHaveBeenCalledExactlyOnceWith(
				...posted("/order/pay", { method: "online" }),
			);
		});

		it.each([
			["is open", { ...AWAITING, paymentStatus: "open" }],
			["costs nothing", { totalCents: 0 }],
			["is paid", { status: "paid", paymentStatus: "paid" }],
			["has expired", { status: "expired" }],
		] as const)("isn't offered for an order that %s", async (_, order) => {
			apiSays({ ...order, transferOffered: true });
			await open();

			expect(hasChoice()).toBe(false);
		});

		it("leaves paying online once this order can't be paid by transfer", async () => {
			apiSays({ transferOffered: true });
			POST.mockResolvedValueOnce(failed(409, "TRANSFER_UNAVAILABLE"));
			await open();
			await pickTransfer();
			await click(m.order_pay_transfer());

			expect(screen.getByRole("alert").textContent).toBe(
				m.error_transfer_unavailable(),
			);
			expect(hasChoice()).toBe(false);

			POST.mockResolvedValueOnce(failed(502, "BAD_GATEWAY"));
			await click(m.order_pay());
			expect(POST).toHaveBeenLastCalledWith(
				...posted("/order/pay", { method: "online" }),
			);
			expect(hasChoice()).toBe(false);
		});

		it("goes back to paying online while another order waits for a transfer", async () => {
			apiSays({ transferOffered: true });
			POST.mockResolvedValue(failed(409, "TRANSFER_OPEN"));
			await open();
			await pickTransfer();
			await click(m.order_pay_transfer());

			expect(screen.getByRole("alert").textContent).toBe(
				m.error_transfer_open(),
			);
			expect(radio(m.order_method_online()).checked).toBe(true);
			expect(isDisabled(m.order_pay())).toBe(false);
			expect(isDisabled(m.order_cancel())).toBe(false);
		});

		it("says that the places are gone when the time ran out meanwhile", async () => {
			apiSays({ transferOffered: true });
			await open();
			await pickTransfer();
			apiSays({ status: "expired" });
			POST.mockResolvedValue(failed(409, "SOLD_OUT"));
			await click(m.order_pay_transfer());

			expect(title()).toBe(m.order_expired_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_expired_sold_out_text(),
			);
			expect(screen.getByRole("link", { name: m.order_again() })).toBeDefined();
			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("lets the buyer go on with the online payment that keeps it from starting", async () => {
			apiSays({ transferOffered: true });
			await open();
			await pickTransfer();
			// Started on another device
			apiSays({ ...AWAITING, paymentStatus: "open" });
			POST.mockResolvedValue(failed(409, "PAYMENT_UNDER_WAY"));
			await click(m.order_pay_transfer());

			expect(title()).toBe(m.order_payment_open_title());
			expect(screen.getByRole("alert").textContent).toBe(
				m.order_error_online_open(),
			);
			expect(isDisabled(m.order_pay_continue())).toBe(false);
			expect(isDisabled(m.order_cancel())).toBe(false);

			// Once it has run out, a transfer can start
			apiSays({
				...AWAITING,
				paymentStatus: "expired",
				transferOffered: true,
			});
			await pass(3_000);
			expect(screen.queryByRole("alert")).toBeNull();
			expect(button(m.order_pay_transfer())).toBeDefined();
		});

		it("shows the transfer when only its answer got lost", async () => {
			apiSays({ transferOffered: true });
			await open();
			await pickTransfer();
			apiSays({
				...AWAITING,
				paymentStatus: "open",
				transferDueDate: "2026-12-15",
				reservedUntil: new Date(NOW + 21 * DAY).toISOString(),
			});
			POST.mockRejectedValue(new TypeError("Failed to fetch"));
			await click(m.order_pay_transfer());

			expect(title()).toBe(m.order_transfer_waiting_title());
			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	it("shows a transfer that only comes to light after its answer got lost", async () => {
		apiSays({ transferOffered: true });
		POST.mockRejectedValue(new TypeError("Failed to fetch"));
		await open();
		fireEvent.click(
			screen.getByRole("radio", { name: m.order_method_transfer() }),
		);
		await click(m.order_pay_transfer());
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());

		// The API was still asking Mollie when it was first read
		apiSays({
			...AWAITING,
			paymentStatus: "open",
			transferDueDate: "2026-12-15",
		});
		await pass(3_000);
		expect(title()).toBe(m.order_transfer_waiting_title());
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("stops looking for it once the order has expired", async () => {
		apiSays({ transferOffered: true });
		POST.mockRejectedValue(new TypeError("Failed to fetch"));
		await open();
		fireEvent.click(
			screen.getByRole("radio", { name: m.order_method_transfer() }),
		);
		await click(m.order_pay_transfer());
		apiSays({ status: "expired" });
		await pass(3_000);
		expect(title()).toBe(m.order_expired_title());

		const reads = statusReads();
		await pass(60 * MINUTE);
		expect(statusReads()).toBe(reads);
	});

	describe("waiting for a transfer", () => {
		const DAY = 24 * 60 * MINUTE;
		const WAITING = {
			...AWAITING,
			paymentStatus: "open",
			transferDueDate: "2026-12-15",
			reservedUntil: new Date(NOW + 21 * DAY).toISOString(),
		} as const;
		const date = "15. Dezember 2026";

		it("names the day to pay by, with no time to count down, and doesn't poll", async () => {
			apiSays(WAITING);
			await open();

			expect(title()).toBe(m.order_transfer_waiting_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_transfer_waiting_text({ date }),
			);
			expect(screen.getByText(date)).toBeDefined();
			expect(screen.queryByRole("timer")).toBeNull();
			expect(screen.queryByText(m.order_reserved_until())).toBeNull();
			expect(screen.queryAllByRole("radio")).toEqual([]);

			await pass(120 * MINUTE);
			expect(statusReads()).toBe(1);
		});

		it("says that it accepts nothing yet", () => {
			expect(m.order_transfer_waiting_text({ date })).toContain(
				"noch keine Annahme",
			);
		});

		it("asks when the buyer does", async () => {
			apiSays(WAITING);
			await open();
			apiSays({ status: "paid", paymentStatus: "paid" });
			await click(m.order_check_again());

			expect(statusReads()).toBe(2);
			expect(title()).toBe(m.order_paid_title());
		});

		it("stops polling once the transfer that was started is there", async () => {
			apiSays({ transferOffered: true });
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			fireEvent.click(
				screen.getByRole("radio", { name: m.order_method_transfer() }),
			);
			await click(m.order_pay_transfer());
			apiSays(WAITING);
			await pass(3_000);
			expect(title()).toBe(m.order_transfer_waiting_title());

			const reads = statusReads();
			await pass(120 * MINUTE);
			expect(statusReads()).toBe(reads);
		});

		it("opens the bank details again", async () => {
			apiSays(WAITING);
			POST.mockResolvedValue(ok(CHECKOUT));
			await open();
			await click(m.order_pay_bank_details());

			expect(POST).toHaveBeenCalledExactlyOnceWith(
				...posted("/order/pay", { method: "transfer" }),
			);
			expect(leaveFor).toHaveBeenCalledExactlyOnceWith(CHECKOUT.checkoutUrl);
		});

		it("polls again once the money has arrived at Mollie", async () => {
			apiSays(WAITING);
			POST.mockResolvedValue(failed(409, "PAYMENT_UNDER_WAY"));
			await open();
			await click(m.order_pay_bank_details());
			expect(title()).toBe(m.order_payment_processing_title());

			apiSays({ status: "paid", paymentStatus: "paid" });
			await pass(3_000);
			expect(title()).toBe(m.order_paid_title());
		});

		it("warns whoever cancels that the money may be on its way", async () => {
			apiSays(WAITING);
			POST.mockResolvedValue({ response: new Response(null, { status: 204 }) });
			await open();
			await click(m.order_cancel());
			expect(screen.getByText(m.order_cancel_transfer())).toBeDefined();
			expect(screen.queryByText(m.order_cancel_open())).toBeNull();

			// Mollie hasn't heard of it yet
			apiSays({ ...WAITING, status: "cancelled" });
			await click(m.order_cancel_submit());
			expect(title()).toBe(m.order_cancelled_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_transfer_cancelled_text(),
			);
			const reads = statusReads();
			await pass(60 * MINUTE);
			expect(statusReads()).toBe(reads);
		});

		it("asks for no more money once the day is over", async () => {
			vi.setSystemTime("2026-12-15T22:59:00Z");
			apiSays(WAITING);
			await open();
			expect(button(m.order_pay_bank_details())).toBeDefined();

			await pass(MINUTE);
			expect(title()).toBe(m.order_transfer_overdue_title());
			expect(
				screen.queryByRole("button", { name: m.order_pay_bank_details() }),
			).toBeNull();
			expect(button(m.order_cancel())).toBeDefined();
			expect(button(m.order_check_again())).toBeDefined();
			expect(statusReads()).toBe(1);
		});

		it("doesn't promise the money back once it has expired, since it can still pay the order", async () => {
			apiSays({ ...WAITING, status: "expired", paymentStatus: "expired" });
			await open();

			expect(title()).toBe(m.order_expired_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_transfer_expired_text(),
			);
			expect(m.order_transfer_expired_text()).toContain(
				"bestell nicht gleich neu",
			);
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

	describe("an invitation's order", () => {
		const BY_INVITATION = { byInvitation: true } as const;
		const TRANSFER = {
			...AWAITING,
			...BY_INVITATION,
			paymentStatus: "open",
			transferDueDate: "2026-12-15",
			reservedUntil: new Date(NOW + 21 * 24 * 60 * MINUTE).toISOString(),
		} as const;

		it("promises no money back before cancelling, since the money can still get its ticket", async () => {
			apiSays({ ...AWAITING, ...BY_INVITATION });
			await open();
			await click(m.order_cancel());

			const dialog = screen.getByRole("dialog").textContent;
			expect(dialog).toContain(m.order_invitation_cancel_text());
			expect(dialog).toContain(m.order_invitation_cancel_open());
			expect(dialog).not.toContain(m.order_cancel_text());
			expect(dialog).not.toContain(m.order_cancel_open());
		});

		it("says the same of a transfer, and how to pay online instead", async () => {
			apiSays(TRANSFER);
			await open();
			expect(
				screen.getByText(m.order_invitation_transfer_switch()),
			).toBeDefined();
			expect(screen.queryByText(m.order_transfer_switch())).toBeNull();

			await click(m.order_cancel());
			const dialog = screen.getByRole("dialog").textContent;
			expect(dialog).toContain(m.order_invitation_cancel_transfer());
			expect(dialog).not.toContain(m.order_cancel_transfer());
		});

		it.each([
			["expired", { status: "expired" }],
			["cancelled", { status: "cancelled" }],
			["cancelled with a transfer", { ...TRANSFER, status: "cancelled" }],
		] as const)("sends whoever wants to order again to their link, not to the shop: %s", async (_, order) => {
			apiSays({ ...order, ...BY_INVITATION });
			await open();

			expect(screen.getByText(m.order_invitation_again())).toBeDefined();
			expect(screen.queryByRole("link", { name: m.order_again() })).toBeNull();
		});

		it("says why the money goes back when the invitation was gone", async () => {
			apiSays({
				...BY_INVITATION,
				status: "expired",
				paymentStatus: "paid",
				refund: { reason: "invitation_taken", amountCents: 4500 },
			});
			await open();

			expect(title()).toBe(m.order_expired_title());
			expect(screen.getByRole("status").textContent).toBe(
				m.order_invitation_taken_text({ amount: formatCents(4500) }),
			);
		});
	});

	it.each([
		404, 400,
	])("says that the link is wrong for a %i", async (status) => {
		GET.mockResolvedValue(failed(status, "whatever"));
		await open();

		expect(title()).toBe(m.invalid_link_title());
		await pass(5 * MINUTE);
		expect(statusReads()).toBe(1);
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
