import { FESTIVAL_TIME_ZONE, intlLocale, middayOn } from "#/lib/intl";

export function formatCents(cents: number) {
	return new Intl.NumberFormat(intlLocale(), {
		style: "currency",
		currency: "EUR",
	}).format(cents / 100);
}

export function formatTime(dateTime: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(new Date(dateTime));
}

/** A calendar date in full, as our mails write it. */
export function formatDay(date: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		dateStyle: "long",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(middayOn(date));
}

/** Minutes and seconds, e.g. 29:05. */
export function formatTimeLeft(ms: number) {
	const seconds = Math.max(0, Math.floor(ms / 1000));
	const rest = String(seconds % 60).padStart(2, "0");
	return `${Math.floor(seconds / 60)}:${rest}`;
}
