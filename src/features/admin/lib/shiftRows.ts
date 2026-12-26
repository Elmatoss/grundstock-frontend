import { addDays, countDays } from "./berlinTime";
import {
	type Instants,
	isTimeProblem,
	readShift,
	type TimeField,
	type TimeProblem,
	type TypedShift,
} from "./shiftTimes";

/** What POST /shift takes at once. */
export const MAX_ROWS = 200;
const DAY_MIN = 24 * 60;

export interface ShiftRow extends TypedShift {
	/** Only this page's, to tell the rows apart. */
	id: number;
}

/** Shifts one after the other, the same on each day. */
export interface ShiftPattern {
	firstDay: string;
	lastDay: string;
	/** "18:00" */
	from: string;
	hours: number;
	perDay: number;
}

export interface SendableRow extends Instants {
	id: number;
}

/** `exists`: there is such a shift already. `double`: a row further up is the same. */
export type RowNote =
	| TimeProblem
	| { field?: undefined; reason: "exists" | "double" };

function atMinute(day: string, minute: number) {
	const time = [Math.floor((minute % DAY_MIN) / 60), minute % 60];
	return {
		date: addDays(day, Math.floor(minute / DAY_MIN)),
		time: time.map((part) => String(part).padStart(2, "0")).join(":"),
	};
}

function minutesOf(hours: number) {
	return Math.round(hours * 60);
}

/** 0 for a pattern that makes none, or isn't complete. */
export function countPattern(pattern: ShiftPattern) {
	const { firstDay, lastDay, from, hours, perDay } = pattern;
	const days = countDays(firstDay, lastDay);
	const isComplete =
		from !== "" &&
		minutesOf(hours) > 0 &&
		hours <= 24 &&
		Number.isInteger(perDay);
	return isComplete && days > 0 && perDay > 0 ? days * perDay : 0;
}

/** The pattern's rows, on Berlin's clocks. Check countPattern() first: it can be any number. */
export function patternRows(pattern: ShiftPattern): TypedShift[] {
	const [hour = 0, minute = 0] = pattern.from.split(":").map(Number);
	const length = minutesOf(pattern.hours);
	const days = countDays(pattern.firstDay, pattern.lastDay);
	return Array.from({ length: days }, (_, day) => day).flatMap((day) =>
		Array.from({ length: pattern.perDay }, (_, index) => {
			const start = hour * 60 + minute + index * length;
			const date = addDays(pattern.firstDay, day);
			const from = atMinute(date, start);
			return {
				date: from.date,
				from: from.time,
				to: atMinute(date, start + length).time,
			};
		}),
	);
}

export function nextRowId(rows: readonly ShiftRow[]) {
	return Math.max(0, ...rows.map(({ id }) => id)) + 1;
}

/** With the others, by start. */
export function addRows(
	rows: readonly ShiftRow[],
	added: readonly TypedShift[],
): ShiftRow[] {
	const firstId = nextRowId(rows);
	return [
		...rows,
		...added.map((shift, index) => ({ ...shift, id: firstId + index })),
	].sort((a, b) => `${a.date} ${a.from}`.localeCompare(`${b.date} ${b.from}`));
}

/** Tells shifts of one type apart; the API writes its times without a fixed form. */
export function timesKey({ startsAt, endsAt }: Instants) {
	return `${Date.parse(startsAt)}-${Date.parse(endsAt)}`;
}

/** Which rows can be sent, and what's to say about the others. */
export function checkRows(
	rows: readonly ShiftRow[],
	existing: readonly Instants[],
) {
	const known = new Set(existing.map(timesKey));
	const seen = new Set<string>();
	const sendable: SendableRow[] = [];
	const notes = new Map<number, RowNote>();
	for (const row of rows) {
		const read = readShift(row);
		if (isTimeProblem(read)) {
			notes.set(row.id, read);
			continue;
		}
		const key = timesKey(read);
		if (known.has(key)) notes.set(row.id, { reason: "exists" });
		else if (seen.has(key)) notes.set(row.id, { reason: "double" });
		else sendable.push({ id: row.id, ...read });
		seen.add(key);
	}
	return { sendable, notes };
}

const TIMES_PATH = /^times\[(\d+)\](?:\.(startsAt|endsAt))?/;

/** Where to show what the API refused: its paths count the rows that were sent. */
export function refusedRows(
	errors: readonly { path: string }[],
	sent: readonly SendableRow[],
) {
	const refused = new Map<number, TimeField>();
	for (const { path } of errors) {
		const [, index, field] = TIMES_PATH.exec(path) ?? [];
		const row = sent[Number(index)];
		if (row) refused.set(row.id, field === "endsAt" ? "to" : "from");
	}
	return refused;
}
