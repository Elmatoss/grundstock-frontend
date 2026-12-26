import type { QueryClient } from "@tanstack/react-query";
import { chooseEdition } from "../lib/editions";
import { editionListQueryOptions } from "./editions";
import { shiftListQueryOptions, shiftTypeListQueryOptions } from "./shifts";
import { teamListQueryOptions } from "./teams";

/** What the shift pages show of the edition that the address names. */
export async function ensureEditionShifts(
	client: QueryClient,
	year: number | undefined,
) {
	const [editions] = await Promise.all([
		client.ensureQueryData(editionListQueryOptions),
		client.ensureQueryData(teamListQueryOptions),
	]);
	const edition = chooseEdition(editions, year);
	if (!edition) return;
	await Promise.all([
		client.ensureQueryData(shiftTypeListQueryOptions(edition.id)),
		client.ensureQueryData(shiftListQueryOptions(edition.id)),
	]);
}
