import { z } from "zod";
import type { Schemas } from "./client";

export type ErrorCode = Schemas["ErrorDto"]["errorCode"];
export type ValidationError = Schemas["ValidationErrorDto"];

// Every code the spec knows. `satisfies` fails the typecheck when `pnpm gen:api`
// brings a code this list lacks, so every code also gets its message.
const ERROR_CODES = {
	ALTCHA_FAILED: true,
	BAD_GATEWAY: true,
	BAD_REQUEST: true,
	CAPACITY_TOO_LOW: true,
	CONFLICT: true,
	EDITION_YEAR_TAKEN: true,
	EMAIL_TAKEN: true,
	FORBIDDEN: true,
	INTERNAL: true,
	INVALID_CREDENTIALS: true,
	INVALID_TOKEN: true,
	INVITATION_TAKEN: true,
	LAST_ADMIN: true,
	MAIL_UNDER_WAY: true,
	NOT_FOUND: true,
	PAYMENT_UNDER_WAY: true,
	PRICE_CHANGED: true,
	PRODUCT_IN_USE: true,
	SALE_CLOSED: true,
	SHIFT_IN_USE: true,
	SHIFT_TYPE_IN_USE: true,
	SOLD_OUT: true,
	TEAM_SLUG_TAKEN: true,
	TOO_MANY_REQUESTS: true,
	TRANSFER_OPEN: true,
	TRANSFER_UNAVAILABLE: true,
	UNAUTHENTICATED: true,
	UNAVAILABLE: true,
	UNPROCESSABLE: true,
	VALIDATION_FAILED: true,
	WRONG_PASSWORD: true,
} satisfies Record<ErrorCode, true>;

function isErrorCode(value: string): value is ErrorCode {
	return Object.hasOwn(ERROR_CODES, value);
}

// Loose on purpose: a proxy's HTML error page or a code from a newer backend
// still becomes an ApiError, with a code derived from the status
const zErrorBody = z.object({
	errorCode: z.string(),
	errors: z
		.array(z.object({ path: z.string(), expected: z.string() }))
		.optional()
		.catch(undefined),
});

function codeForStatus(status: number): ErrorCode {
	switch (status) {
		case 400:
			return "BAD_REQUEST";
		case 401:
			return "UNAUTHENTICATED";
		case 403:
			return "FORBIDDEN";
		case 404:
			return "NOT_FOUND";
		case 409:
			return "CONFLICT";
		case 422:
			return "UNPROCESSABLE";
		case 429:
			return "TOO_MANY_REQUESTS";
		case 502:
			return "BAD_GATEWAY";
		case 503:
		case 504:
			return "UNAVAILABLE";
		default:
			return "INTERNAL";
	}
}

/** `Retry-After` in seconds: delta-seconds or an HTTP date (RFC 9110). */
export function parseRetryAfter(
	value: string | null,
	now = Date.now(),
): number | null {
	if (!value) return null;
	const trimmed = value.trim();
	if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
	// Date.parse alone takes "-5" for a year
	if (!trimmed.endsWith("GMT")) return null;
	const date = Date.parse(trimmed);
	if (Number.isNaN(date)) return null;
	return Math.max(0, Math.ceil((date - now) / 1000));
}

export class ApiError extends Error {
	override readonly name = "ApiError";
	readonly status: number;
	readonly code: ErrorCode;
	/** Seconds until the limit lets the next attempt through; only on a 429. */
	readonly retryAfter: number | null;
	/** With VALIDATION_FAILED from type validation: the paths that didn't match. */
	readonly errors: readonly ValidationError[];

	constructor(
		status: number,
		code: ErrorCode,
		retryAfter: number | null = null,
		errors: readonly ValidationError[] = [],
	) {
		super(`${status} ${code}`);
		this.status = status;
		this.code = code;
		this.retryAfter = retryAfter;
		this.errors = errors;
	}
}

/** Turns a failed response's body (`ErrorDto`, or whatever came instead) into an ApiError. */
export function toApiError(body: unknown, response: Response): ApiError {
	const parsed = zErrorBody.safeParse(body);
	const code =
		parsed.success && isErrorCode(parsed.data.errorCode)
			? parsed.data.errorCode
			: codeForStatus(response.status);
	const retryAfter =
		response.status === 429
			? parseRetryAfter(response.headers.get("Retry-After"))
			: null;
	return new ApiError(
		response.status,
		code,
		retryAfter,
		parsed.success ? (parsed.data.errors ?? []) : [],
	);
}

/** An openapi-fetch result's data, or its error thrown as an ApiError. */
export function unwrap<T>(result: {
	data?: T;
	error?: unknown;
	response: Response;
}): T {
	if (!result.response.ok) throw toApiError(result.error, result.response);
	return result.data as T;
}

export function isApiError(
	error: unknown,
	code?: ErrorCode,
): error is ApiError {
	return (
		error instanceof ApiError && (code === undefined || error.code === code)
	);
}
