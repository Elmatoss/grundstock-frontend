import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { ShopProduct } from "../types";

/** How many are left at the price shown, when the next one costs more. */
export function nextPriceText({ prices: [current, next] }: ShopProduct) {
	if (!next || current?.available == null) return null;
	return m.shop_price_next({
		count: current.available,
		price: formatCents(next.priceCents),
	});
}
