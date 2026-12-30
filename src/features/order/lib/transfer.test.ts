import { describe, expect, it } from "vitest";
import type { OrderAnswer } from "../types";
import { isPastDue } from "./transfer";

const HOUR = 3_600_000;
// Midnight in Berlin, at the end of 15 December
const DAY_OVER = Date.parse("2026-12-15T23:00:00Z");

function answered(
	serverTime: number | null,
	transferDueDate: string | null = "2026-12-15",
): OrderAnswer {
	return {
		order: {
			status: "awaiting_payment",
			reservedUntil: "2026-12-24T12:00:00.000Z",
			totalCents: 4500,
			paymentStatus: "open",
			transferDueDate,
			refund: null,
			transferOffered: false,
			byInvitation: false,
		},
		serverTime,
		// The device's clock is a day behind
		receivedAt: (serverTime ?? DAY_OVER) - 24 * HOUR,
		count: 1,
		isOpenSinceFirst: true,
	};
}

describe("isPastDue", () => {
	it("is over with the due day in Berlin, by the server's clock", () => {
		const answer = answered(DAY_OVER - HOUR);

		expect(isPastDue(answer, null)).toBe(false);
		expect(isPastDue(answer, answer.receivedAt + HOUR - 1)).toBe(false);
		expect(isPastDue(answer, answer.receivedAt + HOUR)).toBe(true);
		expect(isPastDue(answered(DAY_OVER), null)).toBe(true);
	});

	it("isn't told by the device's clock, nor without a transfer", () => {
		expect(isPastDue(answered(null), DAY_OVER + 48 * HOUR)).toBe(false);
		expect(isPastDue(answered(DAY_OVER + HOUR, null), null)).toBe(false);
	});
});
