import { useState } from "react";
import { summarize } from "../lib/pricing";
import type { Cart, ProductsAnswer } from "../types";

export interface PriceChange {
	from: number;
	to: number;
}

type Answer = ProductsAnswer | null | undefined;

function totalOf(cart: Cart, answer: Answer) {
	if (!answer || cart.lines.length === 0) return null;
	return (
		summarize(cart, answer.products, answer.serverTime)?.totalCents ?? null
	);
}

/** When the cart costs something else than at the prices the buyer has seen. */
export function usePriceChange(cart: Cart, answer: Answer) {
	const [seen, setSeen] = useState(answer);
	const from = totalOf(cart, seen);
	const to = totalOf(cart, answer);
	const priceChange: PriceChange | null =
		from !== null && to !== null && from !== to ? { from, to } : null;

	// While something can't be ordered there's no total to compare, so the old prices still count
	const isSettled = cart.lines.length === 0 || (to !== null && !priceChange);
	if (seen !== answer && isSettled) setSeen(answer);

	return { priceChange, dismissPriceChange: () => setSeen(answer) };
}
