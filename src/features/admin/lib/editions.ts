import type { Edition } from "../api/editions";

/**
 * The edition an admin works on: the one the address names, else the next one that hasn't ended, published
 * or not, else the last one.
 */
export function chooseEdition(
	editions: readonly Edition[],
	year: number | undefined,
	now = Date.now(),
): Edition | undefined {
	const byYear = [...editions].sort((a, b) => a.year - b.year);
	return (
		byYear.find((edition) => edition.year === year) ??
		byYear.find(({ endsAt }) => Date.parse(endsAt) > now) ??
		byYear.at(-1)
	);
}
