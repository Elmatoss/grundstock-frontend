import { FESTIVAL_TIME_ZONE, intlLocale } from "#/lib/intl";

/** E.g. "01.02.2027, 13:00", short enough for a table. */
export function formatMoment(dateTime: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(new Date(dateTime));
}
