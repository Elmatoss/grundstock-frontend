import type { Edition } from "../api/editions";
import { readDateTimeField } from "./dateTimeField";

/** How long an invitation may last: until its shift starts, and no longer than the festival. */
export function latestExpiry(
	{ endsAt }: Pick<Edition, "endsAt">,
	shift: { startsAt: string } | null | undefined,
) {
	return shift && Date.parse(shift.startsAt) < Date.parse(endsAt)
		? shift.startsAt
		: endsAt;
}

export type ExpiryProblem = "skipped" | "too_late";

/**
 * Until when it's valid, as typed on Berlin's clocks. Whether that's over already is for the API to say,
 * since this device's clock may be wrong.
 */
export function readExpiry(
	typed: string,
	latest: string,
): { expiresAt: string } | { problem: ExpiryProblem } {
	const expiresAt = readDateTimeField(typed);
	if (!expiresAt) return { problem: "skipped" };
	if (Date.parse(expiresAt) > Date.parse(latest)) {
		return { problem: "too_late" };
	}
	return { expiresAt };
}
