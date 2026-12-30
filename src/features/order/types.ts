import type { Schemas } from "#/lib/api/client";

export type OrderStatus = Schemas["OrderStatusDto"];

/** An order as the account that placed it sees it. */
export type AccountOrder = Schemas["AccountOrderDto"];

/** What the order's link carries: who has both may see, pay and cancel it. */
export type OrderAccess = Schemas["OrderStatusQueryDto"];

/** `transfer`: a bank transfer, for which the order waits. `online`: every other way to pay. */
export type PayMethod = Schemas["OrderPayDto"]["method"];

export interface OrderAnswer {
	order: OrderStatus;
	/** The server's clock when it answered, to the second; null when the answer didn't say. */
	serverTime: number | null;
	/** This device's clock when the answer came. */
	receivedAt: number;
	/** Which answer this is since the page asked first; the polling slows down with it. */
	count: number;
	/** The payment has been open since the first answer: the buyer may just be back from Mollie. */
	isOpenSinceFirst: boolean;
}

/** What the last click on pay or cancel came to. */
export interface ClickOutcome {
	/** This device's clock. */
	at: number;
	/** The page's last answer by then; not told by `at`, since that clock can be set back. */
	count: number;
	/** Null when it worked. */
	error: unknown;
	/** Mollie's page, once a payment has started. */
	checkoutUrl?: string;
	/** How the buyer chose to pay with it; none for cancelling, or going back to an open payment. */
	chosen?: PayMethod;
}
