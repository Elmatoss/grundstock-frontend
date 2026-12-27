import { queryOptions } from "@tanstack/react-query";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { PAGE_SIZE } from "../types";
import { adminKeys, readTimeout } from "./keys";

export type UndeliveredMail = Schemas["UndeliveredMailDto"];

/** A page of the mails that didn't arrive, of all orders and accounts, the latest first. */
export const undeliveredMailsQueryOptions = (offset = 0) =>
	queryOptions({
		queryKey: [...adminKeys.all, "undelivered-mails", { offset }],
		queryFn: async () =>
			unwrap(
				await api.GET("/mail", {
					params: { query: { offset, limit: PAGE_SIZE } },
					signal: readTimeout(),
				}),
			),
	});
