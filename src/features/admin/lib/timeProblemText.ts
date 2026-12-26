import { m } from "#/paraglide/messages";
import type { TimeProblem } from "./shiftTimes";

const TEXTS = {
	missing: () => m.admin_time_missing(),
	out_of_range: () => m.admin_date_out_of_range(),
	skipped: () => m.admin_time_skipped(),
} satisfies Record<TimeProblem["reason"], () => string>;

export function timeProblemText({ reason }: TimeProblem) {
	return TEXTS[reason]();
}
