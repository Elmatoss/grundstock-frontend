import type { Cart, CartHolder, CartLine, ShopProduct } from "../types";
import { countLeft } from "./pricing";

export const MAX_HOLDERS_PER_ORDER = 10;

export const EMPTY_CART: Cart = { lines: [], nextHolderId: 1 };

/** With each product as the shop lists it now; one that has left the shop stays as it was. */
export function withListed(cart: Cart, products: readonly ShopProduct[]): Cart {
	return {
		...cart,
		lines: cart.lines.map(({ product, holders }) => ({
			product: products.find(({ id }) => id === product.id) ?? product,
			holders,
		})),
	};
}

export function countHolders({ lines }: Cart) {
	return lines.reduce((sum, { holders }) => sum + holders.length, 0);
}

export function quantityOf({ lines }: Cart, productId: string) {
	return (
		lines.find(({ product }) => product.id === productId)?.holders.length ?? 0
	);
}

/** Whether one more fits: what the product allows per order, what's left, and 10 in all. */
export function canAdd(cart: Cart, product: ShopProduct) {
	return (
		quantityOf(cart, product.id) <
			Math.min(product.maxPerOrder, countLeft(product.prices)) &&
		countHolders(cart) < MAX_HOLDERS_PER_ORDER
	);
}

export function addHolder(cart: Cart, product: ShopProduct): Cart {
	if (!canAdd(cart, product)) return cart;
	const followsBuyer = product.kind === "shuttle";
	const holder: CartHolder = {
		id: String(cart.nextHolderId),
		firstName: followsBuyer ? null : "",
		lastName: followsBuyer ? null : "",
		email: "",
		shiftId: "",
	};
	const isInCart = quantityOf(cart, product.id) > 0;
	return {
		nextHolderId: cart.nextHolderId + 1,
		lines: isInCart
			? cart.lines.map((line) =>
					line.product.id === product.id
						? { ...line, holders: [...line.holders, holder] }
						: line,
				)
			: [...cart.lines, { product, holders: [holder] }],
	};
}

function mapHolders(
	cart: Cart,
	change: (holders: CartHolder[], line: CartLine) => CartHolder[],
): Cart {
	return {
		...cart,
		lines: cart.lines
			.map((line) => ({ ...line, holders: change(line.holders, line) }))
			.filter(({ holders }) => holders.length > 0),
	};
}

export function removeHolder(cart: Cart, holderId: string) {
	return mapHolders(cart, (holders) =>
		holders.filter(({ id }) => id !== holderId),
	);
}

export function removeLastHolder(cart: Cart, productId: string) {
	return mapHolders(cart, (holders, { product }) =>
		product.id === productId ? holders.slice(0, -1) : holders,
	);
}

export function removeLine(cart: Cart, productId: string): Cart {
	return {
		...cart,
		lines: cart.lines.filter(({ product }) => product.id !== productId),
	};
}

export function updateHolder(
	cart: Cart,
	holderId: string,
	change: Partial<Omit<CartHolder, "id">>,
) {
	return mapHolders(cart, (holders) =>
		holders.map((holder) =>
			holder.id === holderId ? { ...holder, ...change } : holder,
		),
	);
}
