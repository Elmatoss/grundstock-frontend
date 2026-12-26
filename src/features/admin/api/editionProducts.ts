import type { QueryClient } from "@tanstack/react-query";
import { chooseEdition } from "../lib/editions";
import { editionListQueryOptions } from "./editions";
import { productListQueryOptions } from "./products";

/** What the product page shows of the edition that the address names. */
export async function ensureEditionProducts(
	client: QueryClient,
	year: number | undefined,
) {
	const editions = await client.ensureQueryData(editionListQueryOptions);
	const edition = chooseEdition(editions, year);
	if (edition) {
		await client.ensureQueryData(productListQueryOptions(edition.id));
	}
}
