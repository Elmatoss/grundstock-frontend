import { describe, expect, it } from "vitest";
import type { OrderAnswer } from "../types";
import { holdOf, timeLeft } from "./hold";

const END = Date.parse("2026-12-01T12:30:00Z");
const MINUTE = 60_000;
/** The device's clock is this far behind the server's. */
const BEHIND = 180 * MINUTE;

/** Answered this long before the hold ends, or after it when negative. */
function answered(before: number, serverTime: number | null = END - before) {
	return {
		order: {
			status: "reserved",
			reservedUntil: new Date(END).toISOString(),
			totalCents: 4500,
			paymentStatus: null,
			transferDueDate: null,
			refund: null,
			transferOffered: false,
			byInvitation: false,
		},
		serverTime,
		receivedAt: END - before - BEHIND,
		count: 1,
		isOpenSinceFirst: false,
	} satisfies OrderAnswer;
}

describe("timeLeft", () => {
	it("goes by the server's clock", () => {
		const answer = answered(30 * MINUTE);

		expect(timeLeft(answer, answer.receivedAt)).toBe(30 * MINUTE);
		expect(timeLeft(answer, answer.receivedAt + MINUTE)).toBe(29 * MINUTE);
	});

	it("isn't known without it, nor before the page has a clock", () => {
		expect(timeLeft(answered(MINUTE, null), END)).toBeNull();
		expect(timeLeft(answered(MINUTE), null)).toBeNull();
	});
});

describe("holdOf", () => {
	const soon = answered(MINUTE);

	it("runs until the time is up, and then waits for the API to say so", () => {
		expect(holdOf(soon, soon.receivedAt, null)).toBe("running");
		expect(holdOf(soon, soon.receivedAt + MINUTE - 1, null)).toBe("running");
		expect(holdOf(soon, soon.receivedAt + MINUTE, null)).toBe("ending");
		expect(holdOf(soon, soon.receivedAt + 60 * MINUTE, null)).toBe("ending");
	});

	it("is over once the API answered after its end", () => {
		const after = answered(0);

		expect(holdOf(after, after.receivedAt, null)).toBe("over");
		expect(holdOf(after, null, null)).toBe("over");
	});

	it("waits for a newer answer after a refusal, and goes by that", () => {
		expect(holdOf(soon, soon.receivedAt, soon.count)).toBe("ending");
		expect(holdOf(soon, soon.receivedAt, soon.count - 1)).toBe("running");
	});

	it("takes a refusal for its end when the server's clock isn't known", () => {
		const unknown = answered(MINUTE, null);
		const { receivedAt, count } = unknown;

		expect(holdOf(unknown, receivedAt + 60 * MINUTE, null)).toBe("running");
		expect(holdOf(unknown, receivedAt, count)).toBe("ending");
		expect(holdOf(unknown, receivedAt, count - 1)).toBe("over");
	});
});
