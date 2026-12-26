import { FESTIVAL_TIME_ZONE, intlLocale } from "#/lib/intl";
import { getLocale } from "#/paraglide/runtime";

export function localized(text: { de: string; en: string }) {
	return text[getLocale()];
}

/** E.g. "Freitag, 1. Januar 2027 um 18:00". */
export function formatDateTime(dateTime: string) {
	return new Intl.DateTimeFormat(intlLocale(), {
		dateStyle: "full",
		timeStyle: "short",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(new Date(dateTime));
}

/** E.g. "Do., 12.08., 18:00–22:00". */
export function formatShiftTime({
	startsAt,
	endsAt,
}: {
	startsAt: string;
	endsAt: string;
}) {
	const day = new Intl.DateTimeFormat(intlLocale(), {
		weekday: "short",
		day: "2-digit",
		month: "2-digit",
		timeZone: FESTIVAL_TIME_ZONE,
	}).format(new Date(startsAt));
	const time = new Intl.DateTimeFormat(intlLocale(), {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: FESTIVAL_TIME_ZONE,
	});
	return `${day}, ${time.format(new Date(startsAt))}–${time.format(new Date(endsAt))}`;
}

/** Basis points as a percentage: 700 is "7 %". */
export function formatRate(rateBp: number) {
	return new Intl.NumberFormat(intlLocale(), {
		style: "percent",
		maximumFractionDigits: 2,
	}).format(rateBp / 10_000);
}
