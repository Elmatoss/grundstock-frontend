import type { Schemas } from "#/lib/api/client";

export type ShopProduct = Schemas["ShopProductDto"];
export type ShopPrice = Schemas["ShopPriceDto"];
export type TeamShifts = Schemas["TeamShiftsDto"];
export type OrderBody = Schemas["OrderCreateDto"];
export type CreatedOrder = Schemas["CreatedOrderDto"];
export type CurrentEdition = Schemas["CurrentEditionDto"];
export type ShiftRequirement = Exclude<ShopProduct["shiftRequirement"], "none">;

export interface AnswerTime {
	/** The server's clock when it answered; this device's when the answer didn't say. */
	serverTime: number;
	/** This device's clock when the answer came. */
	receivedAt: number;
}

export interface EditionAnswer extends AnswerTime {
	edition: CurrentEdition;
}

export interface ProductsAnswer extends AnswerTime {
	products: ShopProduct[];
	/** 0 to 1: spreads out the pages that wait for the same sale to start. */
	spread: number;
}

/** Who a ticket or seat is for. */
export interface CartHolder {
	/** Only this page's: tells holders apart while others come and go. */
	id: string;
	/** Null follows the buyer's name, which a shuttle seat does until it's typed over. */
	firstName: string | null;
	lastName: string | null;
	/** Empty: the ticket goes to the buyer. */
	email: string;
	/** Empty until one is picked. */
	shiftId: string;
}

export interface CartLine {
	/** As the shop listed it last: it can leave the shop meanwhile. */
	product: ShopProduct;
	holders: CartHolder[];
}

export interface Cart {
	lines: CartLine[];
	nextHolderId: number;
}

export interface BuyerName {
	firstName: string;
	lastName: string;
}

export interface Guest extends BuyerName {
	email: string;
}
