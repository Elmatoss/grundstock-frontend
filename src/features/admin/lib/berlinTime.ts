import { FESTIVAL_TIME_ZONE } from "#/lib/intl";

const MINUTE_MS = 60_000;
// Berlin's offsets, summer time first: a time that the clock change repeats means its first one
const OFFSETS_MIN = [120, 60];

const berlin = new Intl.DateTimeFormat("en-GB", {
	timeZone: FESTIVAL_TIME_ZONE,
	hourCycle: "h23",
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
});

/** A date and a time as the inputs hold them: "2027-08-12" and "18:00". */
export interface BerlinTime {
	date: string;
	time: string;
}

/** What Berlin's clocks show at an instant, whatever zone this device is in. */
export function toBerlin(instant: string | number): BerlinTime {
	const parts = Object.fromEntries(
		berlin
			.formatToParts(new Date(instant))
			.map(({ type, value }) => [type, value]),
	);
	return {
		date: `${parts.year}-${parts.month}-${parts.day}`,
		time: `${parts.hour}:${parts.minute}`,
	};
}

/** The instant at which Berlin's clocks show this, or null if they never do. */
export function fromBerlin({ date, time }: BerlinTime): string | null {
	const wall = Date.parse(`${date}T${time}:00Z`);
	if (Number.isNaN(wall)) return null;
	for (const offset of OFFSETS_MIN) {
		const instant = wall - offset * MINUTE_MS;
		const shown = toBerlin(instant);
		if (shown.date === date && shown.time === time) {
			return new Date(instant).toISOString();
		}
	}
	return null;
}

/** The calendar date so many days later. */
export function addDays(date: string, days: number) {
	const day = new Date(`${date}T00:00:00Z`);
	day.setUTCDate(day.getUTCDate() + days);
	return day.toISOString().slice(0, 10);
}

/** How many calendar days a range has, both ends included; 0 or less when it's the wrong way round. */
export function countDays(first: string, last: string) {
	return (Date.parse(last) - Date.parse(first)) / (24 * 60 * MINUTE_MS) + 1;
}
