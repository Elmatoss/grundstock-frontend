import { z } from "zod";
import { ROLES } from "#/features/account/lib/labels";

export const SORT_FIELDS = ["createdAt", "email", "lastName"] as const;
export type SortField = (typeof SORT_FIELDS)[number];

/**
 * /admin's search params, as the URL carries them: every field optional, and a
 * broken one dropped rather than failing the page. Defaults stay out of the URL.
 */
export const zUserSearch = z.object({
	offset: z.number().int().min(0).optional().catch(undefined),
	limit: z.number().int().min(1).max(100).optional().catch(undefined),
	sortBy: z.enum(SORT_FIELDS).optional().catch(undefined),
	sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
	// The router reads `?search=2026` as a number
	search: z.coerce.string().trim().max(255).optional().catch(undefined),
	role: z.enum(ROLES).optional().catch(undefined),
});

export type UserSearch = z.infer<typeof zUserSearch>;

export const PAGE_SIZE = 10;

/** The API's own defaults made explicit, so equal queries share one cache entry. */
export function normalizeUserQuery(search: UserSearch) {
	return {
		offset: search.offset ?? 0,
		limit: search.limit ?? PAGE_SIZE,
		sortBy: search.sortBy ?? "createdAt",
		sortDir: search.sortDir ?? "desc",
		search: search.search || undefined,
		role: search.role,
	} as const;
}

export type UserQuery = ReturnType<typeof normalizeUserQuery>;

/** The shift pages' search params: the edition by its year, the coming one by default. */
export const zShiftsSearch = z.object({
	year: z.number().int().optional().catch(undefined),
});

/** The shift type stays in the address, so that the way back from a login leads to the same rows. */
export const zNewShiftsSearch = zShiftsSearch.extend({
	type: z.uuid().optional().catch(undefined),
});
