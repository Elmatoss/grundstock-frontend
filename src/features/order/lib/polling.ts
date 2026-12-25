import { isApiError } from "#/lib/api/errors";

// Every 3 s for 30 s, every 10 s until 2 min, every minute until 20 min: about 32 requests in
// 15 minutes, of the 600 everyone behind one IP shares
const SCHEDULE = [
	{ until: 10, delay: 3_000 },
	{ until: 19, delay: 10_000 },
	{ until: 37, delay: 60_000 },
];

const DEFAULT_WAIT_S = 60;

interface PollState {
	/** The order can still change by itself. */
	live: boolean;
	/** Answers and failures since the polling began. */
	answers: number;
	/** Of the last request. */
	error: unknown;
}

/** No order has that reference and token, however often we ask. */
export function isUnknownOrder(error: unknown) {
	return isApiError(error) && (error.status === 404 || error.status === 400);
}

/** How long a 429 asks to wait; 0 for anything else. */
export function waitMs(error: unknown) {
	return isApiError(error, "TOO_MANY_REQUESTS")
		? (error.retryAfter ?? DEFAULT_WAIT_S) * 1000
		: 0;
}

/** Milliseconds until the status is asked for again, or false to stop. */
export function pollDelay({ live, answers, error }: PollState) {
	if (isUnknownOrder(error)) return false;
	const step = SCHEDULE.find(({ until }) => answers < until);
	const wait = waitMs(error);
	if (!step || !(live || wait > 0)) return false;
	return Math.max(step.delay, wait);
}

/** Whether coming back to the tab may ask right away. */
export function mayAsk(
	{ error, errorUpdatedAt }: { error: unknown; errorUpdatedAt: number },
	now = Date.now(),
) {
	return !isUnknownOrder(error) && now >= errorUpdatedAt + waitMs(error);
}
