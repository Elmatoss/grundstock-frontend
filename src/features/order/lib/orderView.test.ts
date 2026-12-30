import { describe, expect, it } from "vitest";
import type { OrderStatus } from "../types";
import {
	type OrderContext,
	type OrderView,
	type OrderViewKind,
	orderView,
} from "./orderView";

const STATUSES: OrderStatus["status"][] = [
	"reserved",
	"awaiting_payment",
	"paid",
	"cancelled",
	"expired",
	"refunded",
];
const PAYMENT_STATUSES: OrderStatus["paymentStatus"][] = [
	null,
	"open",
	"pending",
	"authorized",
	"cancelled",
	"expired",
	"failed",
	"paid",
];
const DUE_DATE = "2026-12-15";
const REFUND = { reason: "sold_out", amountCents: 4500 } as const;

function order(overrides: Partial<OrderStatus>): OrderStatus {
	return {
		status: "reserved",
		reservedUntil: "2026-12-01T12:30:00.000Z",
		totalCents: 4500,
		paymentStatus: null,
		transferDueDate: null,
		refund: null,
		transferOffered: false,
		byInvitation: false,
		...overrides,
	};
}

const HELD: OrderContext = {
	hold: "running",
	isUnderWay: false,
	isConfirming: false,
	isPastDue: false,
	isSoldOut: false,
};
const CONFIRMING: OrderContext = { ...HELD, isConfirming: true };
const ENDING: OrderContext = { ...HELD, hold: "ending" };
const OVER: OrderContext = { ...HELD, hold: "over" };

const NOTHING = {
	pay: null,
	cancel: false,
	orderAgain: false,
	live: false,
	checkable: false,
};
const ACTS = { ...NOTHING, pay: "start", cancel: true };
const WAITS = { ...NOTHING, live: true };
const AGAIN = { ...NOTHING, orderAgain: true };

type Row = [
	status: OrderStatus["status"],
	paymentStatus: OrderStatus["paymentStatus"],
	refund: OrderStatus["refund"],
	context: OrderContext,
	kind: OrderViewKind,
	rest: Omit<OrderView, "kind">,
];

const ROWS = [
	["reserved", null, null, HELD, "reserved", ACTS],
	["reserved", null, null, ENDING, "checking", WAITS],
	["reserved", null, null, OVER, "checking", WAITS],

	["awaiting_payment", null, null, HELD, "reserved", ACTS],
	[
		"awaiting_payment",
		"open",
		null,
		HELD,
		"payment_open",
		{ ...WAITS, pay: "continue", cancel: true },
	],
	["awaiting_payment", "open", null, CONFIRMING, "payment_confirming", WAITS],
	["awaiting_payment", "failed", null, CONFIRMING, "payment_failed", ACTS],
	["awaiting_payment", "pending", null, HELD, "payment_processing", WAITS],
	["awaiting_payment", "authorized", null, HELD, "payment_processing", WAITS],
	["awaiting_payment", "cancelled", null, HELD, "payment_cancelled", ACTS],
	["awaiting_payment", "expired", null, HELD, "payment_expired", ACTS],
	["awaiting_payment", "failed", null, HELD, "payment_failed", ACTS],
	["awaiting_payment", "paid", null, HELD, "payment_returned", ACTS],
	["awaiting_payment", "open", null, ENDING, "checking", WAITS],
	["awaiting_payment", "failed", null, ENDING, "checking", WAITS],
	["awaiting_payment", "paid", null, ENDING, "checking", WAITS],
	["awaiting_payment", null, null, OVER, "expired", AGAIN],
	["awaiting_payment", "open", null, OVER, "late", WAITS],
	["awaiting_payment", "pending", null, OVER, "late", WAITS],
	["awaiting_payment", "authorized", null, OVER, "late", WAITS],
	["awaiting_payment", "cancelled", null, OVER, "expired", AGAIN],
	["awaiting_payment", "expired", null, OVER, "expired", AGAIN],
	["awaiting_payment", "failed", null, OVER, "expired", AGAIN],
	["awaiting_payment", "paid", null, OVER, "expired_returned", AGAIN],

	["paid", null, null, OVER, "paid", NOTHING],
	["paid", "paid", null, OVER, "paid", NOTHING],
	["paid", "failed", null, OVER, "paid", NOTHING],
	["paid", "open", null, HELD, "paid_open", NOTHING],
	["paid", "pending", null, HELD, "paid_processing", NOTHING],
	["paid", "authorized", null, HELD, "paid_processing", NOTHING],
	["paid", "paid", REFUND, OVER, "paid_refund", NOTHING],

	["cancelled", null, null, HELD, "cancelled", AGAIN],
	["cancelled", "failed", null, HELD, "cancelled", AGAIN],
	["cancelled", "open", null, HELD, "cancelled_open", { ...AGAIN, live: true }],
	[
		"cancelled",
		"pending",
		null,
		HELD,
		"cancelled_processing",
		{ ...AGAIN, live: true },
	],
	["cancelled", "paid", REFUND, OVER, "cancelled_refund", AGAIN],
	["cancelled", "paid", null, OVER, "cancelled_returned", AGAIN],

	["expired", null, null, OVER, "expired", AGAIN],
	["expired", "expired", null, OVER, "expired", AGAIN],
	["expired", "paid", REFUND, OVER, "expired_refund", AGAIN],
	["expired", "paid", null, OVER, "expired_returned", AGAIN],

	["refunded", "paid", null, OVER, "refunded", NOTHING],
	["refunded", null, null, OVER, "refunded", NOTHING],
	["refunded", "paid", REFUND, OVER, "refunded_refund", NOTHING],
] as Row[];

describe("orderView", () => {
	it.each(
		ROWS,
	)("%s, payment %s, refund %o, %o: %s", (status, paymentStatus, refund, context, kind, rest) => {
		expect(
			orderView(order({ status, paymentStatus, refund }), context),
		).toEqual({ kind, ...rest });
	});

	describe("with a transfer", () => {
		const OPEN = { ...NOTHING, checkable: true };
		const PAST_DUE = { ...HELD, isPastDue: true };

		it.each([
			[
				"awaiting_payment",
				"open",
				null,
				HELD,
				"transfer_waiting",
				{ ...OPEN, pay: "bank_details", cancel: true },
			],
			// Back from Mollie's page: no payment to wait for in the next seconds
			[
				"awaiting_payment",
				"open",
				null,
				CONFIRMING,
				"transfer_waiting",
				{ ...OPEN, pay: "bank_details", cancel: true },
			],
			[
				"awaiting_payment",
				"open",
				null,
				PAST_DUE,
				"transfer_overdue",
				{ ...OPEN, cancel: true },
			],
			["awaiting_payment", "open", null, ENDING, "checking", WAITS],
			["awaiting_payment", "open", null, OVER, "transfer_overdue", OPEN],
			[
				"awaiting_payment",
				"open",
				null,
				{ ...HELD, isUnderWay: true },
				"payment_processing",
				WAITS,
			],
			[
				"awaiting_payment",
				"pending",
				null,
				PAST_DUE,
				"payment_processing",
				WAITS,
			],
			// Its end takes the order with it: neither another payment nor a hold of weeks
			["awaiting_payment", "expired", null, HELD, "checking", WAITS],
			["awaiting_payment", "cancelled", null, OVER, "checking", WAITS],
			["awaiting_payment", "paid", null, HELD, "checking", WAITS],

			["paid", "paid", null, HELD, "paid", NOTHING],
			["paid", "cancelled", null, HELD, "paid", NOTHING],

			["cancelled", "open", null, HELD, "transfer_cancelled", AGAIN],
			["cancelled", "cancelled", null, HELD, "transfer_cancelled", AGAIN],
			[
				"cancelled",
				"pending",
				null,
				HELD,
				"cancelled_processing",
				{ ...AGAIN, live: true },
			],
			["cancelled", "paid", REFUND, HELD, "cancelled_refund", AGAIN],

			["expired", "expired", null, HELD, "transfer_expired", AGAIN],
			["expired", "paid", null, OVER, "expired_returned", AGAIN],
			["expired", "paid", REFUND, OVER, "expired_refund", AGAIN],
		] as Row[])("%s, payment %s, refund %o, %o: %s", (status, paymentStatus, refund, context, kind, rest) => {
			const transfer = { status, paymentStatus, refund };

			expect(
				orderView(order({ ...transfer, transferDueDate: DUE_DATE }), context),
			).toEqual({ kind, ...rest });
		});
	});

	it("says that the places are gone once a transfer was refused for it", () => {
		const soldOut = { ...OVER, isSoldOut: true };
		const lost = { kind: "expired_sold_out", ...AGAIN };

		expect(orderView(order({ status: "expired" }), soldOut)).toEqual(lost);
		expect(
			orderView(
				order({ status: "awaiting_payment", paymentStatus: "failed" }),
				soldOut,
			),
		).toEqual(lost);
	});

	it("says paid for the order's status alone, whatever the payment or the clock says", () => {
		for (const status of STATUSES) {
			for (const paymentStatus of PAYMENT_STATUSES) {
				for (const refund of [null, REFUND]) {
					for (const hold of ["running", "ending", "over"] as const) {
						for (const isUnderWay of [true, false]) {
							const { kind } = orderView(
								order({ status, paymentStatus, refund }),
								{ ...HELD, hold, isUnderWay, isConfirming: isUnderWay },
							);
							expect(kind.startsWith("paid")).toBe(status === "paid");
						}
					}
				}
			}
		}
	});

	it("doesn't offer to pay an order that costs nothing", () => {
		const view = orderView(order({ totalCents: 0 }), HELD);

		expect(view).toMatchObject({ kind: "reserved", pay: null, cancel: true });
	});

	it("takes an open payment for one under way once the API said so, but not an ended one", () => {
		const underWay = { ...HELD, isUnderWay: true };
		const awaiting = (paymentStatus: OrderStatus["paymentStatus"]) =>
			orderView(order({ status: "awaiting_payment", paymentStatus }), underWay);

		expect(awaiting("open")).toEqual({ kind: "payment_processing", ...WAITS });
		expect(awaiting("failed")).toEqual({ kind: "payment_failed", ...ACTS });
	});
});
