import { describe, expect, it } from "vitest";
import type { OrderPayment, PaymentRefund } from "../api/orders";
import {
	centsLeft,
	paidNothing,
	paymentState,
	refundState,
	strayCents,
} from "./money";

const MOVED = "2027-02-02T10:00:00.000Z";
const BACK = "2027-02-05T10:00:00.000Z";

const refund = (
	status: PaymentRefund["status"],
	amountCents: number,
	movedAt: string | null = null,
	cameBackAt: string | null = null,
): PaymentRefund => ({
	kind: "automatic",
	reason: "sold_out",
	status,
	amountCents,
	movedAt,
	cameBackAt,
});

const payment = (
	refunds: PaymentRefund[],
	status: OrderPayment["status"] = "paid",
): OrderPayment => ({
	id: "p",
	method: "mollie",
	status,
	amountCents: 4500,
	paidAt: status === "paid" ? MOVED : null,
	dueDate: null,
	refunds,
});

describe("where a refund's money is", () => {
	it.each([
		["requested", null, null, "waiting"],
		["queued", null, null, "waiting"],
		["pending", null, null, "waiting"],
		["processing", MOVED, null, "gone"],
		["refunded", MOVED, null, "gone"],
		["failed", MOVED, BACK, "came_back"],
		["cancelled", MOVED, BACK, "came_back"],
		["failed", null, null, "never_left"],
		["cancelled", null, null, "never_left"],
	] as const)("%s, left %s, back %s: %s", (status, moved, back, state) => {
		expect(refundState(refund(status, 4500, moved, back))).toBe(state);
	});
});

describe("a payment", () => {
	it.each([
		["nothing went back", [], "received", 4500],
		["all of it went back", [refund("refunded", 4500, MOVED)], "gone", 0],
		[
			"all of it went back in parts",
			[refund("refunded", 4000, MOVED), refund("processing", 500, MOVED)],
			"gone",
			0,
		],
		[
			"a part went back",
			[refund("refunded", 1000, MOVED)],
			"partly_gone",
			3500,
		],
		["all of it is about to", [refund("queued", 4500)], "going_back", 4500],
		[
			"a part went back and the rest is about to",
			[refund("refunded", 1000, MOVED), refund("pending", 3500)],
			"going_back",
			3500,
		],
		["a part is about to", [refund("queued", 1000)], "received", 4500],
		[
			"it went back and returned",
			[refund("failed", 4500, MOVED, BACK)],
			"received",
			4500,
		],
		["it never left", [refund("cancelled", 4500)], "received", 4500],
		[
			"it went back twice, refunded and charged back",
			[refund("refunded", 4500, MOVED), refund("refunded", 4500, MOVED)],
			"gone",
			-4500,
		],
		[
			"ours was called off, as it had gone back another way",
			[refund("cancelled", 4500), refund("refunded", 4500, MOVED)],
			"gone",
			0,
		],
		[
			"ours was called off, as it's going back another way",
			[refund("cancelled", 4500), refund("pending", 4500)],
			"going_back",
			4500,
		],
	] as const)("%s", (_case, refunds, state, left) => {
		expect(paymentState(payment([...refunds]))).toBe(state);
		expect(centsLeft(payment([...refunds]))).toBe(left);
	});

	it("that never came in keeps its status", () => {
		for (const status of [
			"open",
			"pending",
			"authorized",
			"cancelled",
			"expired",
			"failed",
		] as const) {
			expect(paymentState(payment([], status))).toBe(status);
		}
	});
});

describe("money that paid nothing", () => {
	it.each([
		["reserved", true],
		["awaiting_payment", true],
		["expired", true],
		["cancelled", true],
		["paid", false],
		["refunded", false],
	] as const)("came in for an order that's %s: %s", (status, expected) => {
		const order = { status, payments: [payment([])] };
		expect(paidNothing(payment([]), order)).toBe(expected);
		expect(paidNothing(payment([], "open"), order)).toBe(false);
	});

	it("came in for an order that was paid by hand", () => {
		const online = payment([]);
		const byHand: OrderPayment = { ...payment([]), method: "manual" };
		const payments = [online, byHand];
		expect(paidNothing(online, { status: "paid", payments })).toBe(true);
		expect(paidNothing(byHand, { status: "paid", payments })).toBe(false);
	});

	it("is counted without what went back", () => {
		const payments = [
			payment([refund("refunded", 1000, MOVED)]),
			// More went back than came in, which takes nothing off the others
			payment([refund("refunded", 4500, MOVED), refund("refunded", 1, MOVED)]),
			payment([], "failed"),
		];
		expect(strayCents({ status: "expired", payments })).toBe(3500);
		expect(strayCents({ status: "paid", payments })).toBe(0);
	});
});
