import { m } from "#/paraglide/messages";
import type { AccountTicket, ChangeOutcome, ManagedTicket } from "../types";

function isRenamed({ ticket, update }: ChangeOutcome, now: ManagedTicket) {
	const has = ({ holder }: ManagedTicket) =>
		holder.firstName === update.firstName &&
		holder.lastName === update.lastName;
	return has(now) && !has(ticket);
}

/**
 * What the ticket's own link has to say. That it still works after a change of the address means it was the
 * same one: the page can't know that before. `now` is null until the ticket is loaded again. Nothing about a
 * ticket cancelled since, whose links and QR codes are all dead.
 */
export function linkOutcomeText(
	outcome: ChangeOutcome,
	now: ManagedTicket | null,
) {
	const { email } = outcome.update;
	if (now?.status === "cancelled") return null;
	if (!email) return m.ticket_change_done_name();
	if (now === null) {
		return outcome.isKnown
			? m.ticket_change_checking({ email })
			: m.ticket_change_no_answer();
	}
	return outcome.isKnown || isRenamed(outcome, now)
		? m.ticket_change_done_same({ email })
		: m.ticket_change_not_made();
}

/**
 * What the account's list has to say, null once the ticket has moved on from what the change made of it.
 * `list` is null until it's loaded again.
 */
export function accountOutcomeText(
	outcome: ChangeOutcome<AccountTicket>,
	list: AccountTicket[] | null,
) {
	const { ticket, update, isKnown } = outcome;
	const { email } = update;
	const now = list?.find(({ id }) => id === ticket.id);
	if (now?.status === "cancelled") return null;
	if (!email) {
		return list && now?.code !== ticket.code
			? null
			: m.ticket_change_done_name();
	}
	if (list === null) {
		return isKnown
			? m.ticket_change_done({ email })
			: m.ticket_change_no_answer();
	}
	if (!now) {
		return isKnown
			? m.ticket_change_done_gone({ email })
			: m.ticket_change_likely_gone({ email });
	}
	if (now.code !== ticket.code) {
		return now.holder.email?.toLowerCase() === email.toLowerCase()
			? m.ticket_change_done_new_code({ email })
			: null;
	}
	return isKnown
		? m.ticket_change_done_same({ email })
		: m.ticket_change_not_made();
}
