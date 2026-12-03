import { QueryClient } from "@tanstack/react-query";
import { isRedirect } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { ApiError } from "#/lib/api/errors";
import { type Account, accountKeys } from "../api/account";
import { requireAccount, requireAdmin, safeRedirect } from "./guards";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const visitor: Account = {
	id: "0b7f3c1e-1111-4a5b-8c9d-000000000001",
	email: "visitor@example.com",
	firstName: "Vera",
	lastName: "Visitor",
	locale: "de",
	role: "visitor",
};
const admin: Account = {
	...visitor,
	email: "admin@example.com",
	role: "admin",
};

function answer(status: number, body?: unknown) {
	const response = new Response(null, { status });
	return response.ok ? { data: body, response } : { error: body, response };
}

/** What a guard threw, for assertions on the redirect. */
async function thrown(run: () => unknown) {
	try {
		await run();
	} catch (error) {
		return error;
	}
	throw new Error("expected the guard to throw");
}

function queryClient() {
	return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => GET.mockReset());

describe("requireAccount", () => {
	it("takes a 401 from GET /account as signed out and sends to the login", async () => {
		GET.mockResolvedValue(answer(401, { errorCode: "UNAUTHENTICATED" }));
		const client = queryClient();

		const error = await thrown(() =>
			requireAccount(client, { href: "/konto?tab=1" }),
		);

		expect(isRedirect(error)).toBe(true);
		if (!isRedirect(error)) return;
		expect(error.options.to).toBe("/konto/anmelden");
		expect(error.options.search).toEqual({ redirect: "/konto?tab=1" });
		expect(client.getQueryData(accountKeys.session)).toBeNull();
	});

	it("lets a signed-in account through and hands it on", async () => {
		GET.mockResolvedValue(answer(200, visitor));
		await expect(
			requireAccount(queryClient(), { href: "/konto" }),
		).resolves.toEqual(visitor);
	});

	it("asks the API once, then trusts the cache", async () => {
		const client = queryClient();
		client.setQueryData(accountKeys.session, visitor);
		await requireAccount(client, { href: "/konto" });
		expect(GET).not.toHaveBeenCalled();
	});

	it("fails loudly when the API fails for another reason", async () => {
		GET.mockResolvedValue(answer(503, { errorCode: "UNAVAILABLE" }));
		const error = await thrown(() =>
			requireAccount(queryClient(), { href: "/konto" }),
		);
		expect(isRedirect(error)).toBe(false);
		expect(error).toBeInstanceOf(ApiError);
	});
});

describe("requireAdmin", () => {
	it("lets an admin through", () => {
		expect(() => requireAdmin(admin)).not.toThrow();
	});

	it.each([
		"visitor",
		"shift_lead",
		"checkin",
	] as const)("sends a %s to their account page", async (role) => {
		const error = await thrown(() => requireAdmin({ ...visitor, role }));
		expect(isRedirect(error)).toBe(true);
		if (isRedirect(error)) expect(error.options.to).toBe("/konto");
	});
});

describe("safeRedirect", () => {
	it.each([
		"/konto",
		"/admin?offset=20&role=admin",
		"/archiv/2026#lineup",
	])("keeps the path %s", (path) => {
		expect(safeRedirect(path)).toBe(path);
	});

	it.each([
		"https://evil.example/konto",
		"//evil.example/konto",
		"/\\evil.example",
		"/\t/evil.example",
		"javascript:alert(1)",
		"konto",
		"",
		undefined,
		42,
	])("drops %s", (value) => {
		expect(safeRedirect(value)).toBeUndefined();
	});
});

describe("a 401 anywhere", () => {
	it("forgets the account, which sends the signed-in pages to the login", async () => {
		const { queryClient } = getContext();
		queryClient.setQueryData(accountKeys.session, visitor);

		await queryClient
			.getMutationCache()
			.build(queryClient, {
				mutationFn: () => Promise.reject(new ApiError(401, "UNAUTHENTICATED")),
			})
			.execute(undefined)
			.catch(() => {});

		expect(queryClient.getQueryData(accountKeys.session)).toBeNull();
	});

	it("but not a failed login, which leaves an existing session alone", async () => {
		const { queryClient } = getContext();
		queryClient.setQueryData(accountKeys.session, visitor);

		await queryClient
			.getMutationCache()
			.build(queryClient, {
				mutationFn: () =>
					Promise.reject(new ApiError(401, "INVALID_CREDENTIALS")),
			})
			.execute(undefined)
			.catch(() => {});

		expect(queryClient.getQueryData(accountKeys.session)).toEqual(visitor);
	});
});
