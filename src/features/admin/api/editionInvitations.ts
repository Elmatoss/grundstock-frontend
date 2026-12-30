import type { QueryClient } from "@tanstack/react-query";
import { chooseEdition } from "../lib/editions";
import { ensureEditionShifts } from "./editionShifts";
import { editionListQueryOptions } from "./editions";
import { invitationListQueryOptions } from "./invitations";
import { productListQueryOptions } from "./products";

/** An edition's invitations, and what the form for a new one offers. */
export async function ensureEditionInvitations(
	client: QueryClient,
	year: number | undefined,
) {
	const editions = await client.ensureQueryData(editionListQueryOptions);
	const edition = chooseEdition(editions, year);
	if (!edition) return;
	await Promise.all([
		ensureEditionShifts(client, year),
		client.ensureQueryData(productListQueryOptions(edition.id)),
		client.ensureQueryData(invitationListQueryOptions(edition.id)),
	]);
}
