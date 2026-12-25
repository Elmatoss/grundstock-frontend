import { describe, expect, it } from "vitest";
import { ApiError } from "#/lib/api/errors";
import type { OrderAnswer, OrderStatus } from "../types";
import { isOutdated } from "./clickOutcome";

const AT = Date.parse("2026-12-01T12:00:00Z");
const UNDER_WAY = new ApiError(409, "PAYMENT_UNDER_WAY");
const LIMITED = new ApiError(429, "TOO_MANY_REQUESTS", 60);

const CLICKED = { at: AT, count: 3 };

function answer(
	count: number,
	paymentStatus: OrderStatus["paymentStatus"] = null,
): OrderAnswer {
	return {
		order: {
			status: "awaiting_payment",
			reservedUntil: "2026-12-01T12:30:00.000Z",
			totalCents: 4500,
			paymentStatus,
			refund: null,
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
});
