import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import type { UserQuery } from "../types";
import { adminKeys } from "./keys";

export type User = Schemas["UserDto"];

export const userKeys = {
	all: [...adminKeys.all, "users"] as const,
	list: (query: UserQuery) => [...userKeys.all, "list", query] as const,
};

export const userListQueryOptions = (query: UserQuery) =>
	queryOptions({
		queryKey: userKeys.list(query),
		queryFn: async () => unwrap(await api.GET("/user", { params: { query } })),
	});

// Applies from the account's next request; it stays signed in
export const setUserRoleMutationOptions = mutationOptions({
	mutationKey: ["users", "role"],
	mutationFn: async ({ id, role }: { id: string; role: User["role"] }) =>
		unwrap(
			await api.PUT("/user/{id}/role", {
				params: { path: { id } },
				body: { role },
			}),
		),
	onSuccess: (_user, _vars, _result, { client }) =>
		client.invalidateQueries({ queryKey: userKeys.all }),
});
