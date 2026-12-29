import type { AnswerTime, ProductsAnswer, ShopProduct } from "../types";

export type SaleStatus = "upcoming" | "on_sale" | "sold_out" | "over";

export type ShopState =
	| { kind: "open" | "sold_out" | "closed" | "nothing_listed" }
	| { kind: "upcoming"; opensAt: string };

const SPREAD_MS = 5_000;
const MIN_CHECK_MS = 15_000;
// A timer takes no more than 24.8 days, and a sale can be months away
const MAX_CHECK_MS = 60 * 60_000;

/** `at`: the server's clock, not the device's. */
export function saleStatus(product: ShopProduct, at: number): SaleStatus {
	if (at < Date.parse(product.saleStartsAt)) return "upcoming";
	if (at >= Date.parse(product.saleEndsAt)) return "over";
	return product.prices.length > 0 ? "on_sale" : "sold_out";
}

/** The same rule as the API's `shop.state`: a sale still to start outweighs a sold-out product. */
export function shopState({
	products,
	serverTime,
}: Pick<ProductsAnswer, "products" | "serverTime">): ShopState {
	if (products.length === 0) return { kind: "nothing_listed" };
	const statuses = products.map((product) => saleStatus(product, serverTime));
	if (statuses.includes("on_sale")) return { kind: "open" };
	const [opensAt] = products
		.filter((_, index) => statuses[index] === "upcoming")
		.map(({ saleStartsAt }) => saleStartsAt)
		.sort((a, b) => Date.parse(a) - Date.parse(b));
	if (opensAt) return { kind: "upcoming", opensAt };
	return { kind: statuses.includes("sold_out") ? "sold_out" : "closed" };
}

/** Milliseconds until a sale starts or ends and the list has to be asked for again; false: never. */
export function nextCheckMs(answer: ProductsAnswer, now: number) {
	const times = answer.products.flatMap(({ saleStartsAt, saleEndsAt }) => [
		saleStartsAt,
		saleEndsAt,
	]);
	return msUntilNext(times, answer, now, answer.spread * SPREAD_MS);
}

/** Milliseconds until the first of the times that were ahead when the API answered; false: none was. */
export function msUntilNext(
	times: readonly string[],
	{ serverTime, receivedAt }: AnswerTime,
	now: number,
	delay = 0,
) {
	const next = times
		.map((at) => Date.parse(at))
		.filter((at) => at > serverTime)
		.sort((a, b) => a - b)[0];
	if (next === undefined) return false;
	const serverNow = serverTime + now - receivedAt;
	const wait = next - serverNow + delay;
	// Over already: the last try to ask failed
	if (wait <= 0) return MIN_CHECK_MS;
	return Math.min(wait, MAX_CHECK_MS);
}
