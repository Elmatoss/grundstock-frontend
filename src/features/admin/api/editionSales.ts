import type { QueryClient } from "@tanstack/react-query";
import { chooseEdition } from "../lib/editions";
import { editionListQueryOptions } from "./editions";
import { salesQueryOptions } from "./sales";

/** What the sales page shows of the edition that the address names. */
export async function ensureEditionSales(
	client: QueryClient,
	year: number | undefined,
) {
	const editions = await client.ensureQueryData(editionListQueryOptions);
	const edition = chooseEdition(editions, year);
	if (edition) await client.ensureQueryData(salesQueryOptions(edition.id));
}
