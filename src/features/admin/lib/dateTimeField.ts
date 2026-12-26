import { fromBerlin, toBerlin } from "./berlinTime";
import { DATE_RANGE } from "./shiftTimes";

export const DATE_TIME_RANGE = {
	min: `${DATE_RANGE.min}T00:00`,
	max: `${DATE_RANGE.max}T23:59`,
} as const;

/** An instant as a datetime-local input holds it, on Berlin's clocks. */
export function toDateTimeField(instant: string) {
	const { date, time } = toBerlin(instant);
	return `${date}T${time}`;
}

/** Null if there's no such time. `before` is kept as it is, seconds and all, while its field is unchanged. */
export function readDateTimeField(value: string, before?: string) {
	if (before && toDateTimeField(before) === value) return before;
	const [date = "", time = ""] = value.split("T");
	return fromBerlin({ date, time: time.slice(0, 5) });
}
