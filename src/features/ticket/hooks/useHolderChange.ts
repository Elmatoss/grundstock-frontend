import type { UseMutationOptions } from "@tanstack/react-query";
import { useState } from "react";
import { useSendOnce } from "#/features/admin/hooks/useSendOnce";
import { isChangeUnknown } from "../api/changeHolder";
import type {
	ChangeOutcome,
	HolderChange,
	HolderUpdate,
	ManagedTicket,
} from "../types";

/** The dialog that changes a ticket's holder, and what the page has to say once it has closed. */
export function useHolderChange<T extends ManagedTicket>(
	options: UseMutationOptions<void, Error, HolderChange<T>>,
) {
	const change = useSendOnce(options);
	const [changing, setChanging] = useState<T | null>(null);
	const [outcome, setOutcome] = useState<ChangeOutcome<T> | null>(null);

	const settle = (sent: HolderChange<T>, isKnown: boolean) => {
		setOutcome({ ...sent, isKnown });
		setChanging(null);
	};

	return {
		change,
		changing,
		outcome,
		open: (ticket: T) => {
			change.reset();
			setChanging(ticket);
		},
		close: () => setChanging(null),
		send: (update: HolderUpdate) => {
			if (!changing) return;
			const sent = { ticket: changing, update };
			// Else a link that died for another reason would look as if the last change had ended it. One without
			// an answer may still have.
			setOutcome((last) => (last?.isKnown ? null : last));
			change.send(sent, {
				onSuccess: () => settle(sent, true),
				// Without an answer about an address, only the ticket itself can show how it went
				onError: (error) => {
					if (update.email && isChangeUnknown(error)) settle(sent, false);
				},
			});
		},
	};
}
