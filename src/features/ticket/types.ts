import type { Schemas } from "#/lib/api/client";

export type ManagedTicket = Schemas["ManagedTicketDto"];

export type AccountTicket = Schemas["AccountTicketDto"];

/** What opens a ticket without its link. */
export type TicketAccess = Schemas["TicketLookupDto"];

export type HolderNames = Schemas["TicketHolderDto"];

/** Who a ticket is for from now on. `email` only if it's another address than before. */
export type HolderUpdate = Schemas["TicketHolderUpdateDto"];

export interface HolderChange<T extends ManagedTicket = ManagedTicket> {
	/** As the page showed it. */
	ticket: T;
	update: HolderUpdate;
}

/** What became of a change, as far as anyone knows. */
export interface ChangeOutcome<T extends ManagedTicket = ManagedTicket>
	extends HolderChange<T> {
	/** False if no answer came: it may have been made all the same. */
	isKnown: boolean;
}
