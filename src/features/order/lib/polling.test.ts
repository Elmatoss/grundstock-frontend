import { describe, expect, it } from "vitest";
import { ApiError } from "#/lib/api/errors";
import { mayAsk, pollDelay } from "./polling";

const LIMITED = new ApiError(429, "TOO_MANY_REQUESTS", 90);

/** When a page that keeps getting the same answer asks, in ms since it was opened. */
function askedAt(error: unknown = null) {
	const times = [0];
	let at = 0;
	for (let answers = 1; answers < 1000; answers++) {
		const delay = pollDelay({ live: true, answers, error });
		if (delay === false) return times;
		at += delay;
		times.push(at);
	}
	throw new Error("never stops");
}

describe("pollDelay", () => {
	it("asks quickly at first, then less often, and stops", () => {
		const times = askedAt();

		expect(times.slice(0, 3)).toEqual([0, 3_000, 6_000]);
		expect(times.filter((at) => at <= 30_000)).toHaveLength(10);
		expect(times.at(-1)).toBeGreaterThan(18 * 60_000);
		expect(times.at(-1)).toBeLessThan(21 * 60_000);
	});

	it("leaves most of the 600 requests in 15 minutes to others behind the same IP", () => {
		const inWindow = askedAt().filter((at) => at < 15 * 60_000);

		expect(inWindow.length).toBeLessThan(40);
	});

	it("doesn't ask about an order that can't change by itself", () => {
		expect(pollDelay({ live: false, answers: 0, error: null })).toBe(false);
	});

	it("waits out a 429, and still stops in the end", () => {
		expect(pollDelay({ live: true, answers: 1, error: LIMITED })).toBe(90_000);
		expect(pollDelay({ live: false, answers: 1, error: LIMITED })).toBe(90_000);
		expect(
			pollDelay({
				live: true,
				answers: 1,
				error: new ApiError(429, "TOO_MANY_REQUESTS"),
			}),
		).toBe(60_000);
		expect(askedAt(LIMITED).length).toBeLessThan(40);
	});

	it("goes on after a failure that may pass, and stops for an unknown order", () => {
		const base = { live: true, answers: 1 };

		expect(pollDelay({ ...base, error: new TypeError("network") })).toBe(3_000);
		expect(
			pollDelay({ ...base, error: new ApiError(503, "UNAVAILABLE") }),
		).toBe(3_000);
		expect(pollDelay({ ...base, error: new ApiError(404, "NOT_FOUND") })).toBe(
			false,
		);
	});
});

describe("mayAsk", () => {
	it("holds back on a 429's wait and on an unknown order", () => {
		const limited = { error: LIMITED, errorUpdatedAt: 1_000 };

		expect(mayAsk({ error: null, errorUpdatedAt: 0 }, 1_000)).toBe(true);
		expect(mayAsk(limited, 90_999)).toBe(false);
		expect(mayAsk(limited, 91_000)).toBe(true);
		expect(
			mayAsk({ error: new ApiError(404, "NOT_FOUND"), errorUpdatedAt: 0 }),
		).toBe(false);
	});
});
