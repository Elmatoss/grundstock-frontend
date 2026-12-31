import { queryOptions } from "@tanstack/react-query";
import { api, type Schemas } from "#/lib/api/client";
import { isApiError, unwrap } from "#/lib/api/errors";
import { editionKeys } from "./editions";
import { readTimeout } from "./keys";

export type EditionSales = Schemas["EditionSalesDto"];
export type ProductSales = Schemas["ProductSalesDto"];
export type TierSales = Schemas["TierSalesDto"];

const RELOAD_MS = 60_000;

/**
 * What an edition has sold and holds, or null once the account may no longer see it. The figures move
 * without anybody here, so they're asked for again and again.
 */
export const salesQueryOptions = (editionId: string) =>
	queryOptions({
		queryKey: editionKeys.sales(editionId),
		queryFn: async ({ client }): Promise<EditionSales | null> => {
			try {
				return unwrap(
					await api.GET("/edition/{id}/sales", {
						params: { path: { id: editionId } },
						signal: readTimeout(),
					}),
				);
			} catch (error) {
				// Gone for every year, not only hidden: the next try may fail for another reason
				if (isApiError(error, "FORBIDDEN")) {
					client.setQueriesData(
						{
							queryKey: editionKeys.all,
							predicate: ({ queryKey }) => queryKey.at(-1) === "sales",
						},
						null,
					);
				}
				throw error;
			}
		},
		refetchInterval: ({ state }) => (state.data === null ? false : RELOAD_MS),
	});
