import type { ValidationError } from "#/lib/api/errors";
import type { Cart } from "../types";

const GUEST_FIELDS = ["email", "firstName", "lastName", "locale"] as const;
const HOLDER_FIELDS = ["firstName", "lastName", "email", "shiftId"] as const;

type HolderField = (typeof HOLDER_FIELDS)[number];
type BuyerField = Exclude<(typeof GUEST_FIELDS)[number], "locale">;

/** A part of the form that a refusal named. */
export type Mark =
	| `buyer.${BuyerField}`
	| `line.${string}`
	| `holder.${string}.${HolderField}`;

const LINE_PATH = /^lines\[(\d+)\](?:\.holders\[(\d+)\](?:\.(\w+))?)?/;

function isOneOf<T extends string>(
	values: readonly T[],
	value: string | undefined,
): value is T {
	return values.some((known) => known === value);
}

/**
 * Where to show what the API refused. Its paths count the lines and holders of the request, so `sent` is
 * the cart as it was sent.
 */
export function marksOf(
	errors: readonly ValidationError[],
	sent: Cart,
): Set<Mark> {
	const marks = new Set<Mark>();
	for (const { path } of errors) {
		if (isOneOf(GUEST_FIELDS, path)) {
			if (path !== "locale") marks.add(`buyer.${path}`);
			continue;
		}
		const [, lineIndex, holderIndex, field] = LINE_PATH.exec(path) ?? [];
		const line = sent.lines[Number(lineIndex)];
		if (!line) continue;
		const holder = line.holders[Number(holderIndex)];
		if (holder && isOneOf(HOLDER_FIELDS, field)) {
			marks.add(`holder.${holder.id}.${field}`);
		} else {
			marks.add(`line.${line.product.id}`);
		}
	}
	return marks;
}

/** A guest's fields, refused as a whole: this browser is signed in by now, in another tab. */
export function wasSignedIn(errors: readonly ValidationError[]) {
	return GUEST_FIELDS.every((field) =>
		errors.some(({ path }) => path === field),
	);
}
