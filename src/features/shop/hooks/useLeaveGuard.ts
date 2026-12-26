import { useBlocker } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";

/** Keeps this page until an order under way has its answer: only that holds the reservation's token. */
export function useLeaveGuard(isOrdering: () => boolean) {
	useBlocker({
		shouldBlockFn: ({ current, next }) => {
			// A jump within the page, like the skip link's
			if (current.pathname === next.pathname || !isOrdering()) return false;
			window.alert(m.shop_leave_ordering());
			return true;
		},
		enableBeforeUnload: isOrdering,
	});
}
