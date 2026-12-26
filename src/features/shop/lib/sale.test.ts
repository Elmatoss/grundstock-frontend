import { describe, expect, it } from "vitest";
import { SERVER_TIME, TICKET } from "../fixtures";
import type { ShopProduct } from "../types";
import { nextCheckMs, saleStatus, shopState } from "./sale";

const HOUR = 60 * 60_000;
const later = (ms: number) => new Date(SERVER_TIME + ms).toISOString();

const SOLD_OUT = { ...TICKET, prices: [] };
const OVER = { ...TICKET, saleEndsAt: later(-HOUR) };
const UPCOMING = { ...TICKET, saleStartsAt: later(HOUR) };

describe("saleStatus", () => {
	it("starts and ends with the sale's window", () => {
		const start = Date.parse(TICKET.saleStartsAt);
		const end = Date.parse(TICKET.saleEndsAt);
		expect(saleStatus(TICKET, start - 1)).toBe("upcoming");
		expect(saleStatus(TICKET, start)).toBe("on_sale");
		expect(saleStatus(TICKET, end - 1)).toBe("on_sale");
		expect(saleStatus(TICKET, end)).toBe("over");
	});
});

describe("shopState", () => {
	it.each<[string, ShopProduct[]]>([
		["open", [SOLD_OUT, UPCOMING, TICKET]],
		["upcoming", [SOLD_OUT, UPCOMING, OVER]],
		["sold_out", [SOLD_OUT, OVER]],
		["closed", [OVER]],
		["nothing_listed", []],
	])("is %s", (kind, products) => {
		expect(shopState({ products, serverTime: SERVER_TIME }).kind).toBe(kind);
	});

	it("opens with the first of the sales to come", () => {
		const products = [{ ...TICKET, saleStartsAt: later(2 * HOUR) }, UPCOMING];
		expect(shopState({ products, serverTime: SERVER_TIME })).toEqual({
			kind: "upcoming",
			opensAt: later(HOUR),
		});
	});
});

describe("nextCheckMs", () => {
	function check(products: ShopProduct[], { elapsed = 0, spread = 0 } = {}) {
		// This device's clock is a day off: only the time that passes counts
		const receivedAt = SERVER_TIME - 24 * HOUR;
		return nextCheckMs(
			{ products, serverTime: SERVER_TIME, receivedAt, spread },
			receivedAt + elapsed,
		);
	}
	const soon = [{ ...TICKET, saleStartsAt: later(10 * 60_000) }];

	it("waits for the next sale to start or end", () => {
		expect(check(soon)).toBe(10 * 60_000);
		expect(check(soon, { elapsed: 60_000 })).toBe(9 * 60_000);
	});

	it("spreads waiting pages over 5 seconds", () => {
		expect(check(soon, { spread: 1 })).toBe(10 * 60_000 + 5000);
	});

	it("checks once an hour when it's further away than a timer can wait", () => {
		expect(check([TICKET])).toBe(HOUR);
	});

	it("tries again every 15 seconds when the last try failed", () => {
		expect(check(soon, { elapsed: 11 * 60_000 })).toBe(15_000);
	});

	it("has nothing to wait for once every sale is over", () => {
		expect(check([OVER])).toBe(false);
	});
});
