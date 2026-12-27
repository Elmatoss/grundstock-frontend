import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { isApiError } from "#/lib/api/errors";

/** Nothing was sent. */
export class NotSentError extends Error {
	override readonly name = "NotSentError";
	/**
	 * `exists`: the list has it by now, so the page shows it too. `changed`: what the form promised isn't so
	 * any more.
	 */
	readonly reason: "exists" | "changed" | "list_unknown";

	constructor(reason: NotSentError["reason"], options?: ErrorOptions) {
		super(reason, options);
		this.reason = reason;
	}
}

/**
 * The list as it is right before a change to it. Not through the cache: a request of the page's own waits
 * while the browser is offline, and the change would wait with it.
 */
export async function askFirst<T>(
	client: QueryClient,
	queryKey: QueryKey,
	list: () => Promise<T>,
): Promise<T> {
	try {
		const current = await list();
		// Not if it's gone from the cache: whoever asked has signed out meanwhile
		client.setQueryData<T>(queryKey, (shown) => shown && current);
		return current;
	} catch (cause) {
		if (isApiError(cause) && cause.status < 500) throw cause;
		throw new NotSentError("list_unknown", { cause });
	}
}

// What was typed into a form each time it was sent, by the item it opened with
const sentBefore = new WeakMap<object, unknown[]>();

/**
 * What an edit form has to open with. The list keeps an item's object as long as nothing in it changes, so
 * the next form would take what this one has sent for its own, and undo another admin's change.
 */
export function ownCopy<Item extends object>(item: Item): Item {
	return { ...item };
}

function isGroup(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function merge(typed: unknown, before: unknown[], current: unknown): unknown {
	const same = JSON.stringify(typed);
	if (before.every((value) => JSON.stringify(value) === same)) return current;
	if (!isGroup(typed) || !isGroup(current) || !before.every(isGroup)) {
		return typed;
	}
	return Object.fromEntries(
		Object.entries(typed).map(([field, value]) => [
			field,
			merge(
				value,
				before.map((group) => group[field]),
				current[field],
			),
		]),
	);
}

/**
 * What to send for an edit: a field that was left alone, down to one language of a text, goes as it is by
 * now, not as it was when the form opened, or it would undo another admin's change. One that was sent
 * before and is typed back isn't left alone: that answer may have been lost. An array goes as a whole.
 * `opened` is the form's `ownCopy`.
 */
export function withUntouched<Item extends object, Body extends object>(
	typed: Body,
	opened: Item,
	current: Item,
	bodyOf: (item: Item) => Body,
): Body {
	const before = sentBefore.get(opened) ?? [bodyOf(opened)];
	sentBefore.set(opened, [...before, typed]);
	return merge(typed, before, bodyOf(current)) as Body;
}

/** Shows a change at once: a form opened before the list is loaded again would start with the old values. */
export function showSaved<T extends { id: string }>(
	client: QueryClient,
	queryKey: QueryKey,
	saved: T,
) {
	client.setQueryData<T[]>(queryKey, (items) =>
		items?.map((item) => (item.id === saved.id ? saved : item)),
	);
}
