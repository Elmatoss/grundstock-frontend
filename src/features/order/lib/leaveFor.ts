/** A full page load, which leaves this page in the browser's history. */
export function leaveFor(url: string) {
	window.location.assign(url);
}
