/** What only an admin may see. It goes when the session does (`forgetAccount`). */
export const adminKeys = { all: ["admin"] as const };

const READ_TIMEOUT_MS = 15_000;
const WRITE_TIMEOUT_MS = 30_000;

/** Never sent again by itself: without an answer, the change may have been made all the same. */
export const SENT_ONCE = { networkMode: "always", retry: false } as const;

export function writeTimeout() {
	return AbortSignal.timeout(WRITE_TIMEOUT_MS);
}

export function readTimeout() {
	return AbortSignal.timeout(READ_TIMEOUT_MS);
}
