import { z } from "zod";
import type { OrderAccess } from "#/features/order/types";
import type { Cart, Guest, ShopProduct } from "../types";
import { EMPTY_CART } from "./cart";

/** What the shop keeps in this tab, across reloads and other pages (D71). */
export interface SavedShop {
	cart: Cart;
	guest: Guest;
	/** Placed in this tab, the first one first: nothing else leads back to one that isn't paid yet. */
	orders: OrderAccess[];
}

export const EMPTY_SHOP: SavedShop = {
	cart: EMPTY_CART,
	guest: { firstName: "", lastName: "", email: "" },
	orders: [],
};

const KEY = "gs_shop";

const textSchema = z.object({ de: z.string(), en: z.string() });

const productSchema = z.object({
	id: z.string(),
	kind: z.enum(["merch", "shuttle", "ticket", "token"]),
	name: textSchema,
	description: textSchema.nullable(),
	vatRateBp: z.number(),
	maxPerOrder: z.number(),
	shiftRequirement: z.enum(["mittelgschaftler", "none", "standard"]),
	saleStartsAt: z.string(),
	saleEndsAt: z.string(),
	prices: z.array(
		z.object({ priceCents: z.number(), available: z.number().nullable() }),
	),
}) satisfies z.ZodType<ShopProduct>;

const cartSchema = z.object({
	lines: z.array(
		z.object({
			product: productSchema,
			holders: z.array(
				z.object({
					id: z.string(),
					firstName: z.string().nullable(),
					lastName: z.string().nullable(),
					email: z.string(),
					shiftId: z.string(),
				}),
			),
		}),
	),
	nextHolderId: z.number(),
});

const guestSchema = z.object({
	firstName: z.string(),
	lastName: z.string(),
	email: z.string(),
});

const ordersSchema = z.array(
	z.object({ reference: z.string(), token: z.string() }),
);

// Each part by itself: a cart that an older version of the site saved mustn't take the orders with it
const savedShopSchema = z.object({
	cart: cartSchema.catch(EMPTY_SHOP.cart),
	guest: guestSchema.catch(EMPTY_SHOP.guest),
	orders: ordersSchema.catch(EMPTY_SHOP.orders),
}) satisfies z.ZodType<SavedShop>;

/** Null when nothing is saved, or the browser forbids reading it. */
export function readShop(): SavedShop | null {
	try {
		const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
		return savedShopSchema.safeParse(saved).data ?? null;
	} catch {
		return null;
	}
}

export function writeShop(shop: SavedShop) {
	try {
		sessionStorage.setItem(KEY, JSON.stringify(shop));
	} catch {
		// Browsers can forbid it: the shop then lasts as long as its page
	}
}
