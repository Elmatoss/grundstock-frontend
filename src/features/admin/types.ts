import { z } from "zod";
import { ROLES } from "#/features/account/lib/labels";

export const SORT_FIELDS = ["createdAt", "email", "lastName"] as const;
export type SortField = (typeof SORT_FIELDS)[number];

/**
 * /admin's search params, as the URL carries them: every field optional, and a
 * broken one dropped rather than failing the page. Defaults stay out of the URL,
 * and so does what's searched for: it's mostly somebody's email address (D77).
 */
export const zUserSearch = z.object({
	offset: z.number().int().min(0).optional().catch(undefined),
	limit: z.number().int().min(1).max(100).optional().catch(undefined),
	sortBy: z.enum(SORT_FIELDS).optional().catch(undefined),
	sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
	role: z.enum(ROLES).optional().catch(undefined),
});

export type UserSearch = z.infer<typeof zUserSearch>;

export const PAGE_SIZE = 10;

/** The API's own defaults made explicit, so equal queries share one cache entry. */
export function normalizeUserQuery(address: UserSearch, search: string) {
	return {
		offset: address.offset ?? 0,
		limit: address.limit ?? PAGE_SIZE,
		sortBy: address.sortBy ?? "createdAt",
		sortDir: address.sortDir ?? "desc",
		search: search || undefined,
		role: address.role,
	} as const;
}

export type UserQuery = ReturnType<typeof normalizeUserQuery>;

export const zMailSearch = z.object({
	offset: z.number().int().min(0).optional().catch(undefined),
});

/** What hangs off an edition names it by its year, the coming one by default. */
export const zEditionSearch = z.object({
	year: z.number().int().optional().catch(undefined),
});

/** An order leads to its invitation in the list by the id: no name or address in the page's (D77). */
export const zInvitationSearch = zEditionSearch.extend({
	invitation: z.uuid().optional().catch(undefined),
});

/** The shift type stays in the address, so that the way back from a login leads to the same rows. */
export const zNewShiftsSearch = zEditionSearch.extend({
	type: z.uuid().optional().catch(undefined),
});
