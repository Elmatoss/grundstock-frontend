import type { ValidationError } from "#/lib/api/errors";
import type { Order, OrderSummary } from "../api/orders";
import { readDateTimeField } from "./dateTimeField";

const MINUTE_MS = 60_000;

/** Whether a payment can still be recorded. An expired order is paid late, if it still fits. */
export function isPayable({ status }: Pick<OrderSummary, "status">) {
	return (
		status === "reserved" ||
		status === "awaiting_payment" ||
		status === "expired"
	);
}

export type PaidAtProblem = "skipped" | "before_order";

/**
 * When the money came in, as typed on Berlin's clocks; left empty, the API takes its own now. Whether it's
 * in the future is for the API to say, since this device's clock may be wrong.
 */
export function readPaidAt(
	typed: string,
	{ createdAt }: Pick<Order, "createdAt">,
): { paidAt: string | undefined } | { problem: PaidAtProblem } {
	if (typed === "") return { paidAt: undefined };
	const paidAt = readDateTimeField(typed);
	if (!paidAt) return { problem: "skipped" };
	// The field has no seconds, so the minute of the order itself counts as after it
	const ordered = Math.floor(Date.parse(createdAt) / MINUTE_MS) * MINUTE_MS;
	if (Date.parse(paidAt) < ordered) return { problem: "before_order" };
	return { paidAt };
}

export interface SoldOutPart {
	line: Order["lines"][number];
	/** The holder whose shift is full; null when it's the line's tickets. */
	holder: Order["lines"][number]["holders"][number] | null;
}

const PART_PATH = /^lines\[(\d+)\](?:\.holders\[(\d+)\])?/;

/** What a SOLD_OUT names, by its place in the order. */
export function soldOutParts(
	errors: readonly ValidationError[],
	{ lines }: Pick<Order, "lines">,
): SoldOutPart[] {
	return errors.flatMap(({ path }) => {
		const [, lineIndex, holderIndex] = PART_PATH.exec(path) ?? [];
		const line = lines[Number(lineIndex)];
		if (!line) return [];
		return [{ line, holder: line.holders[Number(holderIndex)] ?? null }];
	});
}
