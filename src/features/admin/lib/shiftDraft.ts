import { z } from "zod";
import type { ShiftRow } from "./shiftRows";

/** The shifts being entered. */
export interface ShiftDraft {
	capacity: string;
	rows: ShiftRow[];
}

/** Each shift type has a draft of its own; the type is empty until one is picked. */
export interface DraftPlace {
	editionId: string;
	shiftTypeId: string;
}

const draftSchema = z.object({
	capacity: z.string(),
	rows: z.array(
		z.object({
			id: z.number(),
			date: z.string(),
			from: z.string(),
			to: z.string(),
		}),
	),
}) satisfies z.ZodType<ShiftDraft>;

function keyOf({ editionId, shiftTypeId }: DraftPlace) {
	return `gs_admin_shifts:${editionId}:${shiftTypeId}`;
}

/** Null when nothing is kept there, or the browser forbids reading it. */
export function readDraft(place: DraftPlace): ShiftDraft | null {
	try {
		const saved = JSON.parse(sessionStorage.getItem(keyOf(place)) ?? "null");
		return draftSchema.safeParse(saved).data ?? null;
	} catch {
		return null;
	}
}

/** Kept in this tab: a session that ends mustn't cost up to 200 rows. */
export function writeDraft(place: DraftPlace, draft: ShiftDraft) {
	try {
		if (draft.rows.length === 0) sessionStorage.removeItem(keyOf(place));
		else sessionStorage.setItem(keyOf(place), JSON.stringify(draft));
	} catch {
		// Browsers can forbid it: the rows then last as long as the page
	}
}

export function removeDraft(place: DraftPlace) {
	writeDraft(place, { capacity: "", rows: [] });
}
