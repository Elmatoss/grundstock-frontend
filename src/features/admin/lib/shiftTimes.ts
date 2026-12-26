import { addDays, type BerlinTime, fromBerlin, toBerlin } from "./berlinTime";

/** A shift as it's typed, in Berlin's time: an end at or before the start is on the next day. */
export interface TypedShift {
	date: string;
	from: string;
	to: string;
}

/** For the date inputs, which would take a year with six digits. */
export const DATE_RANGE = { min: "2000-01-01", max: "2100-12-31" } as const;

export interface Instants {
	startsAt: string;
	endsAt: string;
}

export type TimeField = keyof TypedShift;
export type TimeProblem =
	| { field: TimeField; reason: "missing" }
	| { field: "date"; reason: "out_of_range" }
	/** The clock change skips it. */
	| { field: "from" | "to"; reason: "skipped" };

export function endsNextDay({ from, to }: TypedShift) {
	return from !== "" && to !== "" && to <= from;
}

export function typedShift({ startsAt, endsAt }: Instants): TypedShift {
	const start = toBerlin(startsAt);
	return { date: start.date, from: start.time, to: toBerlin(endsAt).time };
}

// Unchanged, it goes back as it came: the fields can't show seconds, or which of the clock change's two
// hours it is
function instantOf(shown: BerlinTime, before: string | undefined) {
	if (before) {
		const { date, time } = toBerlin(before);
		if (date === shown.date && time === shown.time) return before;
	}
	return fromBerlin(shown);
}

/** The shift's instants, or what's wrong with what was typed. `before` is the shift that's being edited. */
export function readShift(
	typed: TypedShift,
	before?: Instants,
): Instants | TimeProblem {
	for (const field of ["date", "from", "to"] as const) {
		if (typed[field] === "") return { field, reason: "missing" };
	}
	if (typed.date < DATE_RANGE.min || typed.date > DATE_RANGE.max) {
		return { field: "date", reason: "out_of_range" };
	}
	const startsAt = instantOf(
		{ date: typed.date, time: typed.from },
		before?.startsAt,
	);
	if (!startsAt) return { field: "from", reason: "skipped" };
	const endDate = endsNextDay(typed) ? addDays(typed.date, 1) : typed.date;
	const endsAt = instantOf({ date: endDate, time: typed.to }, before?.endsAt);
	if (!endsAt) return { field: "to", reason: "skipped" };
	return { startsAt, endsAt };
}

export function isTimeProblem(
	read: Instants | TimeProblem,
): read is TimeProblem {
	return "reason" in read;
}
