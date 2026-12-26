import { getLocale } from "#/paraglide/runtime";

const EUROS = /^(\d{1,6})(?:[.,](\d{1,2}))?$/;

/**
 * An amount as it's typed, in cents: "80", "80,5" and "80.50". Null for anything else, "1.000" too, which
 * could be a thousand or one.
 */
export function readEuros(typed: string): number | null {
	const match = EUROS.exec(typed.trim());
	if (!match) return null;
	const [, euros, cents = ""] = match;
	return Number(euros) * 100 + Number(cents.padEnd(2, "0"));
}

/** Cents as the field shows them: "80,00", or "80.00" in English. */
export function toEuroField(cents: number) {
	const point = getLocale() === "en" ? "." : ",";
	const rest = String(cents % 100).padStart(2, "0");
	return `${Math.floor(cents / 100)}${point}${rest}`;
}
