import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "#/lib/api/errors";
import { SERVER_TIME, TICKET } from "../fixtures";
import type { OrderBody } from "../types";
import {
	createOrderMutationOptions,
	isOutcomeUnknown,
	NotOrderedError,
	shopProductsQueryOptions,
} from "./shop";

const { GET, POST } = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));

function ask() {
	return new QueryClient().fetchQuery(shopProductsQueryOptions);
}

function response(status: number, headers?: HeadersInit) {
	return new Response(null, { status, headers });
}

describe("shopProductsQueryOptions", () => {
	beforeEach(() => {
		GET.mockReset();
	});

	it("tells the server's clock, or this device's when the answer has none", async () => {
		const Date_ = new Date(SERVER_TIME).toUTCString();
		GET.mockResolvedValueOnce({
			data: [TICKET],
			response: response(200, { Date: Date_ }),
		}).mockResolvedValueOnce({ data: [TICKET], response: response(200) });

		expect((await ask())?.serverTime).toBe(SERVER_TIME);
		const answer = await ask();
		expect(answer?.serverTime).toBe(answer?.receivedAt);
	});

	it("takes a 404 for a shop with nothing in it yet", async () => {
		GET.mockResolvedValueOnce({
			error: { errorCode: "NOT_FOUND" },
			response: response(404),
		});
		expect(await ask()).toBeNull();
	});
});

describe("createOrderMutationOptions", () => {
	function order(accountId: string | null) {
		const client = new QueryClient();
		return client
			.getMutationCache()
			.build(client, createOrderMutationOptions)
			.execute({ body: {} as OrderBody, accountId });
	}
	beforeEach(() => {
		GET.mockReset();
		POST.mockReset();
	});

	it("is sent once, however it fails", async () => {
		POST.mockRejectedValue(new TypeError("Failed to fetch"));
		await expect(order(null)).rejects.toThrow();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("is sent for the account the page shows", async () => {
		GET.mockResolvedValue({ data: { id: "a" }, response: response(200) });
		POST.mockResolvedValue({ data: "created", response: response(201) });
		await expect(order("a")).resolves.toBe("created");
	});

	it.each([
		[
			"another account is signed in",
			{ data: { id: "b" }, response: response(200) },
			new NotOrderedError("other_account"),
		],
		[
			"the account can't be asked for",
			{ error: {}, response: response(502) },
			new NotOrderedError("account_unknown"),
		],
		[
			"nobody is signed in any more",
			{ error: { errorCode: "UNAUTHENTICATED" }, response: response(401) },
			new ApiError(401, "UNAUTHENTICATED"),
		],
	])("isn't sent when %s", async (_, answer, error) => {
		GET.mockResolvedValue(answer);
		await expect(order("a")).rejects.toThrow(error);
		expect(POST).not.toHaveBeenCalled();
	});
});

describe("isOutcomeUnknown", () => {
	it.each([
		["a timeout", new DOMException("", "TimeoutError"), true],
		["a lost connection", new TypeError("Failed to fetch"), true],
		["a gateway's error", new ApiError(502, "BAD_GATEWAY"), true],
		["a refusal", new ApiError(409, "SOLD_OUT"), false],
		["not being sent", new NotOrderedError("account_unknown"), false],
	])("after %s: %s", (_, error, isUnknown) => {
		expect(isOutcomeUnknown(error)).toBe(isUnknown);
	});
});
