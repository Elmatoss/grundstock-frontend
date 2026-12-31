import { FESTIVAL_TIME_ZONE, intlLocale, middayOn } from "#/lib/intl";

/** E.g. "01.02.2027, 13:00", short enough for a table. */
export function formatMoment(dateTime: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(new Date(dateTime));
}

/** A calendar date with its weekday, e.g. "Mo., 1. Feb. 2027". */
export function formatWeekday(date: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		weekday: "short",
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(middayOn(date));
}
