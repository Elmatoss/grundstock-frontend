import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderStatus } from "../types";
import { orderStatusQueryOptions } from "./order";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const NOW = Date.parse("2026-12-01T12:00:00Z");
const access = { reference: "GS27-VERA02", token: "secret" };

function answer(
	order: Partial<OrderStatus>,
	headers: Record<string, string> = {},
) {
	return {
		data: {
			status: "reserved",
			reservedUntil: "2026-12-01T12:30:00.000Z",
			totalCents: 4500,
			paymentStatus: null,
			transferDueDate: null,
			refund: null,
			...order,
		},
		response: new Response(null, { status: 200, headers }),
	};
}

function ask(client = new QueryClient()) {
	return client.fetchQuery({
		...orderStatusQueryOptions(access),
		staleTime: 0,
	});
}

describe("orderStatusQueryOptions", () => {
	beforeEach(() => {
		GET.mockReset();
		vi.useFakeTimers({ now: NOW });
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("tells the server's clock next to the device's, or that it doesn't know it", async () => {
		GET.mockResolvedValueOnce(
			answer({}, { Date: "Tue, 01 Dec 2026 13:00:00 GMT" }),
		).mockResolvedValueOnce(answer({}));

		expect(await ask()).toMatchObject({
			serverTime: NOW + 3_600_000,
			receivedAt: NOW,
		});
		expect(await ask()).toMatchObject({ serverTime: null, receivedAt: NOW });
	});

	it("counts its answers", async () => {
		GET.mockResolvedValue(answer({}));
		const client = new QueryClient();

		expect((await ask(client)).count).toBe(1);
		expect((await ask(client)).count).toBe(2);
	});

	it("remembers whether the payment has been open since the first answer", async () => {
		const says = (paymentStatus: OrderStatus["paymentStatus"]) =>
			GET.mockResolvedValue(
				answer({ status: "awaiting_payment", paymentStatus }),
			);
		const client = new QueryClient();
		says("open");
		expect((await ask(client)).isOpenSinceFirst).toBe(true);
		expect((await ask(client)).isOpenSinceFirst).toBe(true);

		says("failed");
		expect((await ask(client)).isOpenSinceFirst).toBe(false);
		says("open");
		expect((await ask(client)).isOpenSinceFirst).toBe(false);
	});

	it.each<Partial<OrderStatus>>([
		{ status: "awaiting_payment", paymentStatus: "paid" },
		{
			status: "awaiting_payment",
			paymentStatus: "failed",
			refund: { reason: "sold_out", amountCents: 4500 },
		},
		{ status: "cancelled", paymentStatus: "paid" },
		{ status: "expired", paymentStatus: "paid" },
	])("asks again before it believes %o", async (torn) => {
		GET.mockResolvedValueOnce(answer(torn)).mockResolvedValueOnce(
			answer({ status: "paid", paymentStatus: "paid" }),
		);

		expect((await ask()).order.status).toBe("paid");
		expect(GET).toHaveBeenCalledTimes(2);
	});

	it("believes it the second time", async () => {
		GET.mockResolvedValue(
			answer({ status: "awaiting_payment", paymentStatus: "paid" }),
		);

		expect((await ask()).order.status).toBe("awaiting_payment");
		expect(GET).toHaveBeenCalledTimes(2);
	});

	it.each<Partial<OrderStatus>>([
		{ status: "awaiting_payment", paymentStatus: "open" },
		{ status: "paid", paymentStatus: "paid" },
		{
			status: "cancelled",
			paymentStatus: "paid",
			refund: { reason: "order_cancelled", amountCents: 4500 },
		},
	])("asks once for %o", async (order) => {
		GET.mockResolvedValue(answer(order));

		await ask();

		expect(GET).toHaveBeenCalledTimes(1);
	});
});
