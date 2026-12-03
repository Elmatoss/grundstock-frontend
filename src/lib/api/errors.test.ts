import { describe, expect, it } from "vitest";
import {
	ApiError,
	isApiError,
	parseRetryAfter,
	toApiError,
	unwrap,
} from "./errors";

function response(status: number, headers: Record<string, string> = {}) {
	return new Response(null, { status, headers });
}

describe("toApiError", () => {
	it("takes the code from an ErrorDto", () => {
		const error = toApiError(
			{ statusCode: 400, errorCode: "INVALID_TOKEN", message: "…" },
			response(400),
		);
		expect(error).toBeInstanceOf(ApiError);
		expect(error.status).toBe(400);
		expect(error.code).toBe("INVALID_TOKEN");
		expect(error.retryAfter).toBeNull();
		expect(error.errors).toEqual([]);
	});

	it("keeps the failing paths of VALIDATION_FAILED", () => {
		const errors = [{ path: "password", expected: "string & MinLength<10>" }];
		const error = toApiError(
			{ statusCode: 400, errorCode: "VALIDATION_FAILED", message: "…", errors },
			response(400),
		);
		expect(error.code).toBe("VALIDATION_FAILED");
		expect(error.errors).toEqual(errors);
	});

	it("reads Retry-After on a 429", () => {
		const error = toApiError(
			{ statusCode: 429, errorCode: "TOO_MANY_REQUESTS", message: "…" },
			response(429, { "Retry-After": "540" }),
		);
		expect(error.code).toBe("TOO_MANY_REQUESTS");
		expect(error.retryAfter).toBe(540);
	});

	it("ignores Retry-After on anything but a 429", () => {
		const error = toApiError(
			{ statusCode: 503, errorCode: "UNAVAILABLE", message: "…" },
			response(503, { "Retry-After": "30" }),
		);
		expect(error.retryAfter).toBeNull();
	});

	it("derives the code from the status when the body is no ErrorDto", () => {
		// a proxy's HTML page, an empty 401, a code from a newer backend
		expect(toApiError("<html>Bad Gateway</html>", response(502)).code).toBe(
			"BAD_GATEWAY",
		);
		expect(toApiError(undefined, response(401)).code).toBe("UNAUTHENTICATED");
		expect(
			toApiError(
				{ statusCode: 409, errorCode: "SOMETHING_NEW", message: "…" },
				response(409),
			).code,
		).toBe("CONFLICT");
		expect(toApiError(undefined, response(429)).code).toBe("TOO_MANY_REQUESTS");
		expect(toApiError(null, response(500)).code).toBe("INTERNAL");
	});
});

describe("parseRetryAfter", () => {
	const now = Date.parse("2026-12-03T12:00:00Z");

	it("reads delta-seconds", () => {
		expect(parseRetryAfter("120", now)).toBe(120);
		expect(parseRetryAfter(" 0 ", now)).toBe(0);
	});

	it("reads an HTTP date, rounding up", () => {
		expect(parseRetryAfter("Thu, 03 Dec 2026 12:01:30 GMT", now)).toBe(90);
	});

	it("never goes below zero for a date in the past", () => {
		expect(parseRetryAfter("Thu, 03 Dec 2026 11:00:00 GMT", now)).toBe(0);
	});

	it("gives up on a missing or unreadable header", () => {
		expect(parseRetryAfter(null, now)).toBeNull();
		expect(parseRetryAfter("", now)).toBeNull();
		expect(parseRetryAfter("soon", now)).toBeNull();
		expect(parseRetryAfter("-5", now)).toBeNull();
	});
});

describe("unwrap", () => {
	it("returns the data of a successful response", () => {
		expect(unwrap({ data: { id: "1" }, response: response(200) })).toEqual({
			id: "1",
		});
		expect(
			unwrap({ data: undefined, response: response(204) }),
		).toBeUndefined();
	});

	it("throws the error of a failed one as an ApiError", () => {
		const result = {
			error: { statusCode: 409, errorCode: "LAST_ADMIN", message: "…" },
			response: response(409),
		};
		expect(() => unwrap(result)).toThrow(ApiError);
		try {
			unwrap(result);
		} catch (error) {
			expect(isApiError(error, "LAST_ADMIN")).toBe(true);
			expect(isApiError(error, "EMAIL_TAKEN")).toBe(false);
		}
	});
});
