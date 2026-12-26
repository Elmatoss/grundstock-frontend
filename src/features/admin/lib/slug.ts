const MAX_LENGTH = 50;
const GERMAN: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };

/** The API's rule: lowercase words joined by hyphens. */
export const SLUG_PATTERN = "[a-z0-9]+(-[a-z0-9]+)*";

/** A name as a short address: "Auf- und Abbau" is "auf-und-abbau". */
export function slugOf(name: string) {
	return name
		.toLowerCase()
		.replace(/[äöüß]/g, (letter) => GERMAN[letter] ?? letter)
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/[^a-z0-9]+/g, "-")
		.slice(0, MAX_LENGTH)
		.replace(/^-|-$/g, "");
}
