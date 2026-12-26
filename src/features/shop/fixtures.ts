import type { Cart, ShopProduct, TeamShifts } from "./types";

// Test data only. The sale runs, there are 2 tickets at 80 € and 3 more at 100 €
export const SERVER_TIME = Date.parse("2027-02-01T12:00:00Z");

export const TICKET: ShopProduct = {
	id: "11111111-1111-4111-8111-111111111111",
	kind: "ticket",
	name: { de: "Festivalticket", en: "Festival ticket" },
	description: null,
	vatRateBp: 700,
	maxPerOrder: 4,
	shiftRequirement: "standard",
	saleStartsAt: "2027-01-01T12:00:00Z",
	saleEndsAt: "2027-08-01T12:00:00Z",
	prices: [
		{ priceCents: 8000, available: 2 },
		{ priceCents: 10_000, available: 3 },
	],
};

export const SHUTTLE: ShopProduct = {
	...TICKET,
	id: "22222222-2222-4222-8222-222222222222",
	kind: "shuttle",
	name: { de: "Shuttle hin", en: "Shuttle there" },
	vatRateBp: 1900,
	maxPerOrder: 10,
	shiftRequirement: "none",
	prices: [{ priceCents: 1000, available: null }],
};

export const BAR_SHIFT = "33333333-3333-4333-8333-333333333333";
export const TOILET_SHIFT = "44444444-4444-4444-8444-444444444444";

function shift(id: string, freePlaces: number) {
	return {
		id,
		startsAt: "2027-08-12T16:00:00Z",
		endsAt: "2027-08-12T20:00:00Z",
		freePlaces,
	};
}

export function shiftsWith(bar: number, toilets = 5): TeamShifts[] {
	return [
		{
			id: "55555555-5555-4555-8555-555555555555",
			slug: "bar",
			name: { de: "Bar", en: "Bar" },
			description: null,
			shiftTypes: [
				{
					id: "66666666-6666-4666-8666-666666666666",
					name: { de: "Ausschank", en: "Serving" },
					description: null,
					shifts: [shift(BAR_SHIFT, bar)],
				},
				{
					id: "77777777-7777-4777-8777-777777777777",
					name: { de: "Klodienst", en: "Toilets" },
					description: null,
					shifts: [shift(TOILET_SHIFT, toilets)],
				},
			],
		},
	];
}

/** Holders "1", "2", … in the order given, each with the shift named, or none. */
export function cartOf(
	...lines: { product: ShopProduct; shiftIds: string[] }[]
): Cart {
	let nextHolderId = 1;
	return {
		lines: lines.map(({ product, shiftIds }) => ({
			product,
			holders: shiftIds.map((shiftId) => {
				const id = String(nextHolderId++);
				return {
					id,
					firstName: `Vera${id}`,
					lastName: "Beispiel",
					email: "",
					shiftId,
				};
			}),
		})),
		nextHolderId,
	};
}
