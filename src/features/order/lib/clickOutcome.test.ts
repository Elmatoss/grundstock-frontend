import { describe, expect, it } from "vitest";
import { ApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { OrderAnswer, OrderStatus } from "../types";
import { clickErrorText, isOutdated, isUnderWay } from "./clickOutcome";

const AT = Date.parse("2026-12-01T12:00:00Z");
const UNDER_WAY = new ApiError(409, "PAYMENT_UNDER_WAY");
const LIMITED = new ApiError(429, "TOO_MANY_REQUESTS", 60);

const CLICKED = { at: AT, count: 3 };

function answer(
	count: number,
	paymentStatus: OrderStatus["paymentStatus"] = null,
	transferDueDate: string | null = null,
): OrderAnswer {
	return {
		order: {
			status: "awaiting_payment",
			reservedUntil: "2026-12-01T12:30:00.000Z",
			totalCents: 4500,
			paymentStatus,
			transferDueDate,
			refund: null,
			transferOffered: false,
			byInvitation: false,
		},
		// Earlier than the click by the device's clock, which can be set back
		serverTime: AT - 3_600_000,
		receivedAt: AT - 3_600_000,
		count,
		isOpenSinceFirst: false,
	};
}

describe("isOutdated", () => {
	it("takes a click that worked for news until the next answer", () => {
		const worked = { ...CLICKED, error: null };

		expect(isOutdated(worked, answer(3), AT)).toBe(false);
		expect(isOutdated(worked, answer(4), AT)).toBe(true);
	});

	it("keeps a payment under way until an answer says how it ended", () => {
		const underWay = { ...CLICKED, error: UNDER_WAY };

		expect(isOutdated(underWay, answer(3, "failed"), AT)).toBe(false);
		expect(isOutdated(underWay, answer(4, "open"), AT)).toBe(false);
		expect(isOutdated(underWay, answer(4, "pending"), AT)).toBe(false);
		expect(isOutdated(underWay, answer(4, "failed"), AT)).toBe(true);
	});

	it("keeps a 429 for as long as it says to wait", () => {
		const limited = { ...CLICKED, error: LIMITED };

		expect(isOutdated(limited, answer(4), AT + 59_999)).toBe(false);
		expect(isOutdated(limited, answer(4), null)).toBe(false);
		expect(isOutdated(limited, answer(3), AT + 60_000)).toBe(true);
	});

	it("keeps any other error until the next click", () => {
		const lost = { ...CLICKED, error: new TypeError("Failed to fetch") };

		expect(isOutdated(lost, answer(4), AT + 3_600_000)).toBe(false);
	});

	it.each([
		["whose answer got lost", new TypeError("Failed to fetch")],
		["that another device was faster with", UNDER_WAY],
	])("drops a transfer's start %s, once the transfer is there", (_, error) => {
		const lost = { ...CLICKED, error, chosen: "transfer" } as const;

		expect(isOutdated(lost, answer(3, "open", "2026-12-15"), AT)).toBe(false);
		expect(isOutdated(lost, answer(4, "open"), AT)).toBe(false);
		expect(isOutdated(lost, answer(4, "open", "2026-12-15"), AT)).toBe(true);
	});

	it("keeps why a transfer's bank details couldn't be opened", () => {
		const lost = { ...CLICKED, error: new TypeError("Failed to fetch") };

		expect(isOutdated(lost, answer(4, "open", "2026-12-15"), AT)).toBe(false);
	});
});

describe("isUnderWay", () => {
	const online = answer(4, "open").order;
	const transfer = answer(4, "open", "2026-12-15").order;

	it("believes the API that a payment is under way", () => {
		expect(isUnderWay(null, online)).toBe(false);
		expect(isUnderWay({ ...CLICKED, error: LIMITED }, online)).toBe(false);
		const refused = { ...CLICKED, error: UNDER_WAY };
		expect(isUnderWay(refused, online)).toBe(true);
		expect(isUnderWay(refused, transfer)).toBe(true);
		expect(isUnderWay({ ...refused, chosen: "online" }, online)).toBe(true);
	});

	it("doesn't take an open online payment that keeps a transfer from starting for one", () => {
		const refused = {
			...CLICKED,
			error: UNDER_WAY,
			chosen: "transfer",
		} as const;

		expect(isUnderWay(refused, online)).toBe(false);
	});
});

describe("clickErrorText", () => {
	const view = {
		kind: "payment_open",
		pay: "continue",
		cancel: true,
		orderAgain: false,
		live: true,
		checkable: false,
	} as const;
	const refused = { ...CLICKED, error: UNDER_WAY, chosen: "transfer" } as const;
	const order = answer(4, "open").order;

	it("says what keeps a transfer from starting while an online payment is open", () => {
		expect(clickErrorText(refused, view, order)).toBe(
			m.order_error_online_open(),
		);
	});

	it("sends an invitee back to their link rather than to the shop", () => {
		expect(
			clickErrorText(refused, view, { ...order, byInvitation: true }),
		).toBe(m.order_invitation_error_online_open());
	});

	it("says that a payment is under way once it is, or when no transfer was asked for", () => {
		const processing = {
			...view,
			kind: "payment_processing",
			pay: null,
		} as const;

		expect(clickErrorText(refused, processing, order)).toBe(
			m.error_payment_under_way(),
		);
		expect(clickErrorText({ ...refused, chosen: undefined }, view, order)).toBe(
			m.error_payment_under_way(),
		);
	});
});
