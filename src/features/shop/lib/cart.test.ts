import { describe, expect, it } from "vitest";
import { SHUTTLE, TICKET } from "../fixtures";
import type { Cart, ShopProduct } from "../types";
import {
	addHolder,
	canAdd,
	countHolders,
	EMPTY_CART,
	quantityOf,
	removeHolder,
	removeLastHolder,
	removeLine,
	updateHolder,
	withListed,
} from "./cart";

function add(cart: Cart, product: ShopProduct, count = 1) {
	return Array.from({ length: count }).reduce<Cart>(
		(next) => addHolder(next, product),
		cart,
	);
}

describe("cart", () => {
	it("holds no more of a product than one order may", () => {
		const cart = add(EMPTY_CART, TICKET, 5);
		expect(quantityOf(cart, TICKET.id)).toBe(4);
		expect(canAdd(cart, TICKET)).toBe(false);
	});

	it("holds no more of a product than there are left, at all prices together", () => {
		const scarce = { ...TICKET, maxPerOrder: 10 };
		expect(quantityOf(add(EMPTY_CART, scarce, 9), TICKET.id)).toBe(5);
	});

	it("holds no more than 10 tickets and seats in all", () => {
		const cart = add(add(EMPTY_CART, TICKET, 4), SHUTTLE, 10);
		expect(countHolders(cart)).toBe(10);
		expect(quantityOf(cart, SHUTTLE.id)).toBe(6);
		expect(canAdd(cart, SHUTTLE)).toBe(false);
	});

	it("gives a seat the buyer's name until it's typed over, and a ticket none", () => {
		const cart = add(add(EMPTY_CART, TICKET), SHUTTLE);
		const names = cart.lines.map(({ holders: [holder] }) => holder?.firstName);
		expect(names).toEqual(["", null]);
	});

	it("never gives two holders the same id, even after one is gone", () => {
		const cart = add(removeHolder(add(EMPTY_CART, TICKET, 2), "2"), TICKET);
		expect(cart.lines[0]?.holders.map(({ id }) => id)).toEqual(["1", "3"]);
	});

	it("changes and removes only the holder meant", () => {
		const cart = updateHolder(add(EMPTY_CART, TICKET, 3), "2", {
			firstName: "Vera",
		});
		expect(
			removeHolder(cart, "1").lines[0]?.holders.map(
				({ firstName }) => firstName,
			),
		).toEqual(["Vera", ""]);
		expect(
			removeLastHolder(cart, TICKET.id).lines[0]?.holders.map(({ id }) => id),
		).toEqual(["1", "2"]);
	});

	it("follows what the shop says about a product, and keeps one that left it", () => {
		const cart = add(add(EMPTY_CART, TICKET), SHUTTLE);
		const changed = { ...TICKET, shiftRequirement: "none" as const };
		expect(
			withListed(cart, [changed]).lines.map(({ product }) => product),
		).toEqual([changed, SHUTTLE]);
	});

	it("drops a line with its last holder", () => {
		const cart = add(add(EMPTY_CART, TICKET), SHUTTLE);
		expect(removeLastHolder(cart, TICKET.id).lines).toHaveLength(1);
		expect(removeLine(cart, SHUTTLE.id).lines).toHaveLength(1);
	});
});
