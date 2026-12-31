import type { QueryClient } from "@tanstack/react-query";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { editionKeys } from "../api/editions";
import {
	ARTIST_TICKET,
	answerGet,
	button,
	click,
	EDITION,
	EVENING,
	FESTIVAL_TICKET,
	field,
	goTo,
	lost,
	marked,
	NOW,
	ok,
	open,
	pass,
	refused,
	resetSays,
	SHUTTLE,
	says,
	type,
} from "../testing";
import { ProductsPage } from "./ProductsPage";
import { ShiftsPage } from "./ShiftsPage";

const { GET, POST, PUT, DELETE } = vi.hoisted(() => ({
	GET: vi.fn(),
	POST: vi.fn(),
	PUT: vi.fn(),
	DELETE: vi.fn(),
}));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST, PUT, DELETE } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<object>()),
	...(await import("../testing")).fakeRouter,
}));

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	resetSays();
	goTo({});
	GET.mockReset().mockImplementation(answerGet);
	for (const write of [POST, PUT, DELETE]) write.mockReset();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

const price = (number: number) => m.admin_tier_price({ number });
const quantity = (number: number) => m.admin_tier_quantity({ number });
const alertText = () => screen.getByRole("alert").textContent;

/** What else shows products, their prices or their capacity. */
const MOVED = [shopKeys.all, editionKeys.sales(EDITION.id)];
const expectReloaded = (queryClient: QueryClient) =>
	expect(
		MOVED.map((key) => queryClient.getQueryState(key)?.isInvalidated),
	).toEqual([true, true]);

/** The cells' text of a table's rows, without its head. Intl's spaces don't break. */
function rowsOf(label: string) {
	return within(screen.getByRole("table", { name: label }))
		.getAllByRole("row")
		.slice(1)
		.map((row) =>
			[...row.children].map((cell) =>
				cell.textContent?.replaceAll("\u00a0", " "),
			),
		);
}

function edit(name: string) {
	return click(m.admin_edit_item({ name }));
}

const { id: _id, editionId: _editionId, sold, held, ...BODY } = FESTIVAL_TICKET;
const USED = m.admin_product_used_count({ count: sold + held });

const DAY_TICKET = {
	kind: "ticket",
	name: { de: "Tagesticket", en: "Day ticket" },
	description: null,
	vatRateBp: 700,
	capacity: 100,
	saleStartsAt: "2027-02-01T11:00:00.000Z",
	saleEndsAt: "2027-08-13T10:00:00.000Z",
	hidden: false,
	maxPerOrder: 4,
	shiftRequirement: "none",
	position: 4,
	prices: [
		{ priceCents: 4550, quantity: 60 },
		{ priceCents: 5000, quantity: null },
	],
} as const;

/** The form for a day ticket with two tiers. */
async function openNew() {
	const view = await open(<ProductsPage />);
	await click(m.admin_product_new());
	type(m.admin_product_shift(), "none");
	type(m.admin_name_de(), "Tagesticket");
	type(m.admin_name_en(), "Day ticket");
	type(price(1), "45,50");
	await click(m.admin_tier_add());
	type(quantity(1), "60");
	type(price(2), "50.00");
	type(m.admin_product_capacity(), "100");
	type(m.admin_sale_start(), "2027-02-01T12:00");
	type(m.admin_sale_end(), "2027-08-13T12:00");
	return view;
}

describe("the products", () => {
	it("are listed in the shop's order, hidden ones too", async () => {
		await open(<ProductsPage />);
		const rows = rowsOf(m.admin_tab_products());
		expect(rows.map((cells) => cells.slice(0, 3))).toEqual([
			[
				"FestivalticketTicket · Normale Schicht",
				"150 zu 80,00 €200 zu 100,50 €Rest zu 120,00 €",
				"120 von 500Reserviert: 3",
			],
			["Shuttle hinShuttle", "10,00 €", "0 von 50Reserviert: 0"],
			[
				"KünstlerticketTicket · Keine Schicht · verborgen",
				"0,00 €",
				"0, kein eigenes LimitReserviert: 0",
			],
		]);
		expect(rows[0]?.[3]).toMatch(
			/1\. Dezember 2026.*00:00 bis .*12\. August 2027.*14:00/,
		);
	});

	it("are there in English", async () => {
		overwriteGetLocale(() => "en");
		await open(<ProductsPage />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Products",
		);
		expect(rowsOf("Products")[0]?.slice(0, 3)).toEqual([
			"Festival ticketTicket · Regular shift",
			"150 at €80.00200 at €100.50The rest at €120.00",
			"120 of 500Reserved: 3",
		]);
		await edit("Festival ticket");
		expect(field("Price in euros, tier 2").value).toBe("100.50");
	});

	it("are another year's when it's picked", async () => {
		await open(<ProductsPage />);
		type(m.admin_edition(), "2028");
		await pass();
		expect(screen.getByText(m.admin_products_empty())).toBeTruthy();
	});

	it("wait for a festival when there's none", async () => {
		says.editions = [];
		await open(<ProductsPage />);
		expect(screen.getByText(m.admin_no_edition())).toBeTruthy();
	});
});

describe("the coverage", () => {
	it("says how many places are missing, or that nothing limits the tickets", async () => {
		await open(<ProductsPage />);
		expect(rowsOf(m.admin_coverage_title())).toEqual([
			["Normales Ticket", "377", "300", "Fehlende Plätze: 77"],
			[
				"Mittelgschaftler:innen",
				"kein Limit",
				"40",
				m.admin_coverage_no_limit(),
			],
		]);
	});

	it("is enough with a place for every ticket", async () => {
		says.coverage = [
			{ requirement: "standard", ticketsLeft: 300, freePlaces: 300 },
			{ requirement: "mittelgschaftler", ticketsLeft: 0, freePlaces: 0 },
		];
		await open(<ProductsPage />);
		expect(rowsOf(m.admin_coverage_title()).map((cells) => cells[3])).toEqual([
			m.admin_coverage_enough(),
			m.admin_coverage_enough(),
		]);
	});

	it("is loaded again after a change to a product", async () => {
		PUT.mockImplementation(async () => {
			says.coverage = [
				{ requirement: "standard", ticketsLeft: 77, freePlaces: 300 },
			];
			return ok({ ...FESTIVAL_TICKET, capacity: 200 });
		});
		await open(<ProductsPage />);
		await edit("Festivalticket");
		type(m.admin_product_capacity(), "200");
		await click(m.admin_save());
		expect(rowsOf(m.admin_coverage_title())).toEqual([
			["Normales Ticket", "77", "300", m.admin_coverage_enough()],
		]);
	});

	it("is out of date after a change to a shift", async () => {
		const { queryClient, unmount } = await open(<ProductsPage />);
		unmount();
		PUT.mockResolvedValue(ok({ ...EVENING, capacity: 9 }));
		await open(<ShiftsPage />, queryClient);
		const name = screen
			.getAllByRole("button", { name: /^Ausschank, .* bearbeiten$/ })
			.map((edit) => edit.getAttribute("aria-label") ?? "")[0];
		await click(name ?? "");
		type(m.admin_capacity(), "9");
		await click(m.admin_save());
		expect(PUT).toHaveBeenCalledTimes(1);
		expect(
			queryClient.getQueryState(["admin", "editions", EDITION.id, "products"])
				?.isInvalidated,
		).toBe(true);
	});
});

describe("a new product", () => {
	it("is created with its tiers", async () => {
		const added = {
			...SHUTTLE,
			...DAY_TICKET,
			id: "new",
			prices: [...DAY_TICKET.prices],
		};
		POST.mockImplementation(async () => {
			says.products = [FESTIVAL_TICKET, added];
			return ok(added, 201);
		});
		const { queryClient } = await openNew();
		for (const key of MOVED) queryClient.setQueryData(key, "old");
		await click(m.admin_save());

		expect(POST).toHaveBeenCalledExactlyOnceWith(
			"/product",
			expect.objectContaining({
				body: { ...DAY_TICKET, editionId: EDITION.id },
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(rowsOf(m.admin_tab_products())[1]?.[1]).toBe(
			"60 zu 45,50 €Rest zu 50,00 €",
		);
		expectReloaded(queryClient);
	});

	it("can be hidden and free, without a limit", async () => {
		POST.mockResolvedValue(ok(ARTIST_TICKET, 201));
		await openNew();
		await click(m.admin_tier_remove_item({ number: 2 }));
		type(price(1), "0");
		type(quantity(1), "");
		type(m.admin_product_capacity(), "");
		await click(m.admin_save());
		expect(marked()).toEqual([price(1)]);
		expect(alertText()).toBe(m.admin_form_marked());
		expect(POST).not.toHaveBeenCalled();

		fireEvent.click(screen.getByRole("checkbox"));
		expect(marked()).toEqual([]);
		await click(m.admin_save());
		expect(POST.mock.calls[0]?.[1].body).toMatchObject({
			hidden: true,
			capacity: null,
			prices: [{ priceCents: 0, quantity: null }],
		});
	});

	it("is a shuttle without a shift, with its usual VAT rate", async () => {
		POST.mockResolvedValue(ok(SHUTTLE, 201));
		await openNew();
		type(m.admin_product_shift(), "standard");
		type(m.admin_kind(), "shuttle");
		expect(field(m.admin_product_shift()).disabled).toBe(true);
		await click(m.admin_save());
		expect(POST.mock.calls[0]?.[1].body).toMatchObject({
			kind: "shuttle",
			shiftRequirement: "none",
			vatRateBp: 1900,
		});
	});

	it("needs to say whether it takes a shift", async () => {
		await openNew();
		type(m.admin_product_shift(), "");
		await click(m.admin_save());
		expect(field(m.admin_product_shift()).validity.valueMissing).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("needs a number for every tier but the last", async () => {
		await openNew();
		type(quantity(1), "");
		await click(m.admin_save());
		expect(field(quantity(1)).validity.valueMissing).toBe(true);
		expect(field(quantity(2)).validity.valid).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("marks what doesn't fit until it does", async () => {
		await openNew();
		type(price(1), "1.000");
		type(price(2), "45");
		type(m.admin_sale_end(), "2027-08-15T18:01");
		// Not before the first try
		expect(marked()).toEqual([]);
		await click(m.admin_save());
		expect(marked()).toEqual([price(1), m.admin_sale_end()]);
		type(price(1), "45,00");
		expect(marked()).toEqual([price(2), m.admin_sale_end()]);
		type(price(1), "44");
		type(m.admin_sale_end(), "2027-08-15T18:00");
		expect(marked()).toEqual([]);
		expect(screen.queryByRole("alert")).toBeNull();
		expect(POST).not.toHaveBeenCalled();
	});

	it("marks the sale's end when the festival ends earlier by now", async () => {
		POST.mockImplementation(async () => {
			says.editions = [{ ...EDITION, endsAt: "2027-08-13T09:00:00.000Z" }];
			return refused(400, "VALIDATION_FAILED");
		});
		await openNew();
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_sale_end()]);
		expect(alertText()).toBe(m.error_validation_failed());
	});

	it("marks what VALIDATION_FAILED names", async () => {
		POST.mockResolvedValue(
			refused(400, "VALIDATION_FAILED", [
				"name.en",
				"prices[1].priceCents",
				"prices[0].quantity",
				"capacity",
				"saleStartsAt",
			]),
		);
		await openNew();
		await click(m.admin_save());
		expect(marked()).toEqual([
			m.admin_name_en(),
			quantity(1),
			price(2),
			m.admin_product_capacity(),
			m.admin_sale_start(),
		]);
		expect(field(price(1)).value).toBe("45,50");
		// The second tier is another one now
		await click(m.admin_tier_remove_item({ number: 1 }));
		expect(marked()).toEqual([]);
	});

	it("isn't added twice after a lost answer", async () => {
		POST.mockImplementation(() => {
			says.products = [
				FESTIVAL_TICKET,
				{ ...SHUTTLE, kind: "ticket", name: DAY_TICKET.name },
			];
			return lost();
		});
		await openNew();
		await click(m.admin_save());
		expect(alertText()).toBe(m.admin_outcome_unknown());
		await click(m.admin_save());
		expect(alertText()).toBe(m.admin_refused_exists());
		expect(POST).toHaveBeenCalledTimes(1);
		expect(field(price(1)).value).toBe("45,50");
	});

	it("isn't the same as one of another kind with its name", async () => {
		says.products = [{ ...SHUTTLE, name: DAY_TICKET.name }];
		POST.mockResolvedValue(ok(SHUTTLE, 201));
		await openNew();
		await click(m.admin_save());
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("can be sold until the festival's new end once it was extended", async () => {
		POST.mockResolvedValue(ok(SHUTTLE, 201));
		await openNew();
		says.editions = [{ ...EDITION, endsAt: "2027-08-16T16:00:00.000Z" }];
		type(m.admin_sale_end(), "2027-08-16T12:00");
		await click(m.admin_save());
		expect(POST).not.toHaveBeenCalled();
		expect(marked()).toEqual([]);
		await click(m.admin_save());
		expect(POST.mock.calls[0]?.[1].body.saleEndsAt).toBe(
			"2027-08-16T10:00:00.000Z",
		);
	});

	it.each([
		[m.admin_max_per_order, "11"],
		[m.admin_position, "1001"],
		[m.admin_product_capacity, "100001"],
		[() => quantity(1), "100001"],
	])("isn't sent with more than the API takes (%#)", async (label, value) => {
		await openNew();
		type(label(), value);
		await click(m.admin_save());
		expect(field(label()).validity.rangeOverflow).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("isn't sent while nobody knows what's there", async () => {
		await openNew();
		says.products = null;
		await click(m.admin_save());
		expect(alertText()).toBe(m.admin_refused_list_unknown());
		expect(POST).not.toHaveBeenCalled();
	});

	it("is sent once on a double click", async () => {
		POST.mockImplementation(
			() => new Promise((answer) => setTimeout(answer, 50, ok(SHUTTLE, 201))),
		);
		await openNew();
		const save = button(m.admin_save());
		fireEvent.click(save);
		fireEvent.click(save);
		await pass(100);
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("has at most ten tiers", async () => {
		await open(<ProductsPage />);
		await click(m.admin_product_new());
		for (let count = 1; count < 10; count++) await click(m.admin_tier_add());
		expect(button(m.admin_tier_add()).hasAttribute("disabled")).toBe(true);
	});
});

describe("a product", () => {
	it("is changed with its tiers as a whole", async () => {
		PUT.mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		type(price(2), "99,90");
		await click(m.admin_tier_remove_item({ number: 3 }));
		await click(m.admin_save());
		expect(PUT).toHaveBeenCalledExactlyOnceWith(
			"/product/{id}",
			expect.objectContaining({
				params: { path: { id: FESTIVAL_TICKET.id } },
				body: {
					...BODY,
					prices: [
						{ priceCents: 8000, quantity: 150 },
						{ priceCents: 9990, quantity: 200 },
					],
				},
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("is changed in its VAT rate, number per order and place", async () => {
		PUT.mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		type(m.admin_vat(), "1900");
		type(m.admin_max_per_order(), "6");
		type(m.admin_position(), "9");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			...BODY,
			vatRateBp: 1900,
			maxPerOrder: 6,
			position: 9,
		});
	});

	it("keeps its sale's start and end together when another admin moved it", async () => {
		PUT.mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		says.products = [
			{ ...FESTIVAL_TICKET, saleEndsAt: "2027-03-01T11:00:00.000Z" },
		];
		type(m.admin_sale_start(), "2027-04-01T12:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			...BODY,
			saleStartsAt: "2027-04-01T10:00:00.000Z",
		});
	});

	it("keeps its kind and shift together when another admin gave it a shift", async () => {
		const ticket = { ...SHUTTLE, kind: "ticket" } as const;
		says.products = [ticket];
		PUT.mockResolvedValue(ok(SHUTTLE));
		await open(<ProductsPage />);
		await edit("Shuttle hin");
		says.products = [{ ...ticket, shiftRequirement: "standard" }];
		type(m.admin_kind(), "shuttle");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toMatchObject({
			kind: "shuttle",
			shiftRequirement: "none",
		});
	});

	it("is listed at the price this form shows when another admin made it free", async () => {
		const hidden = { ...SHUTTLE, hidden: true };
		says.products = [hidden];
		PUT.mockResolvedValue(ok(SHUTTLE));
		await open(<ProductsPage />);
		await edit("Shuttle hin");
		says.products = [
			{ ...hidden, prices: [{ priceCents: 0, quantity: null }], position: 7 },
		];
		fireEvent.click(screen.getByRole("checkbox"));
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toMatchObject({
			hidden: false,
			prices: SHUTTLE.prices,
			position: 7,
		});
	});

	it("forgets what an earlier form tried", async () => {
		PUT.mockResolvedValueOnce(
			refused(409, "CAPACITY_TOO_LOW"),
		).mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		type(quantity(1), "10");
		await click(m.admin_save());
		await click(m.admin_cancel());
		await edit("Festivalticket");
		const prices = [{ priceCents: 7000, quantity: null }];
		says.products = [{ ...FESTIVAL_TICKET, prices }];
		type(m.admin_name_en(), "The ticket");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.prices).toEqual(prices);
	});

	it("keeps the tiers another admin changed while it was open", async () => {
		PUT.mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		const prices = [
			{ quantity: 100, priceCents: 7000 },
			{ quantity: null, priceCents: 9000 },
		];
		says.products = [{ ...FESTIVAL_TICKET, hidden: true, prices }];
		type(m.admin_product_capacity(), "450");
		// Typed another way, the price is still the same
		type(price(1), "80");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			...BODY,
			capacity: 450,
			hidden: true,
			prices,
		});
	});

	it("gets this form's tiers when both changed them, never a mix", async () => {
		PUT.mockResolvedValue(ok(FESTIVAL_TICKET));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		says.products = [
			{ ...FESTIVAL_TICKET, prices: [{ priceCents: 7000, quantity: null }] },
		];
		type(price(3), "125");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body.prices).toEqual([
			{ priceCents: 8000, quantity: 150 },
			{ priceCents: 10050, quantity: 200 },
			{ priceCents: 12500, quantity: null },
		]);
	});

	it("can be changed back after a lost answer", async () => {
		await open(<ProductsPage />);
		await edit("Shuttle hin");
		PUT.mockImplementationOnce(() => {
			says.products = [{ ...SHUTTLE, capacity: 30 }];
			return lost();
		}).mockResolvedValue(ok(SHUTTLE));
		type(m.admin_product_capacity(), "30");
		await click(m.admin_save());
		type(m.admin_product_capacity(), "50");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.capacity).toBe(50);
	});

	it("shows a change at once, for the next one to start from", async () => {
		await open(<ProductsPage />);
		await edit("Shuttle hin");
		PUT.mockImplementation(async () => {
			// The list takes its time from here on
			GET.mockImplementation(() => new Promise(() => {}));
			return ok({
				...SHUTTLE,
				prices: [{ priceCents: 1250, quantity: null }],
			});
		});
		type(price(1), "12,50");
		await click(m.admin_save());
		await edit("Shuttle hin");
		expect(field(price(1)).value).toBe("12,50");
	});

	it("keeps another VAT rate than the usual ones", async () => {
		says.products = [{ ...SHUTTLE, vatRateBp: 550 }];
		PUT.mockResolvedValue(ok(SHUTTLE));
		await open(<ProductsPage />);
		await edit("Shuttle hin");
		expect(field(m.admin_vat()).value).toBe("550");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body.vatRateBp).toBe(550);
	});

	it("keeps its kind and shift once it's sold", async () => {
		await open(<ProductsPage />);
		await edit("Festivalticket");
		expect(field(m.admin_kind()).disabled).toBe(true);
		expect(field(m.admin_product_shift()).disabled).toBe(true);
		await click(m.admin_cancel());
		await edit("Künstlerticket");
		expect(field(m.admin_kind()).disabled).toBe(false);
		expect(field(m.admin_product_shift()).disabled).toBe(false);
	});

	it("marks the shift when PRODUCT_IN_USE refuses it", async () => {
		PUT.mockResolvedValue(refused(409, "PRODUCT_IN_USE"));
		await open(<ProductsPage />);
		await edit("Künstlerticket");
		type(m.admin_product_shift(), "standard");
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_product_shift()]);
		expect(alertText()).toBe(m.error_product_in_use());
	});

	it("marks the kind when someone ordered it meanwhile, to be set back", async () => {
		PUT.mockImplementation(async () => {
			says.products = [{ ...ARTIST_TICKET, held: 1 }];
			return refused(409, "PRODUCT_IN_USE");
		});
		await open(<ProductsPage />);
		await edit("Künstlerticket");
		type(m.admin_kind(), "shuttle");
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_kind()]);
		expect(field(m.admin_kind()).disabled).toBe(false);
	});

	it.each([
		["the capacity", "100", ["150", "200", ""], [m.admin_product_capacity]],
		["the tiers", "500", ["50", "20", "10"], [1, 2, 3]],
		["both", "100", ["50", "20", "10"], [1, 2, 3, m.admin_product_capacity]],
	] as const)("marks %s when CAPACITY_TOO_LOW refuses it", async (_what, capacity, quantities, expected) => {
		PUT.mockResolvedValue(refused(409, "CAPACITY_TOO_LOW"));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		type(m.admin_product_capacity(), capacity);
		quantities.forEach((count, index) => {
			type(quantity(index + 1), count);
		});
		await click(m.admin_save());
		expect(marked()).toEqual(
			expected.map((label) =>
				typeof label === "number" ? quantity(label) : label(),
			),
		);
		expect(screen.getAllByText(USED)).toHaveLength(expected.length);
		expect(alertText()).toBe(m.error_capacity_too_low());
		expect(field(m.admin_product_capacity()).value).toBe(capacity);
	});

	it("goes by what's sold by now when CAPACITY_TOO_LOW refuses it", async () => {
		PUT.mockResolvedValue(refused(409, "CAPACITY_TOO_LOW"));
		await open(<ProductsPage />);
		await edit("Festivalticket");
		says.products = [{ ...FESTIVAL_TICKET, sold: 197 }];
		type(m.admin_product_capacity(), "160");
		await click(m.admin_tier_remove_item({ number: 3 }));
		await click(m.admin_tier_remove_item({ number: 2 }));
		await click(m.admin_save());
		expect(marked()).toEqual([quantity(1), m.admin_product_capacity()]);
		expect(
			screen.getAllByText(m.admin_product_used_count({ count: 200 })),
		).toHaveLength(2);
	});

	it("marks only its tiers when another admin raised the capacity", async () => {
		PUT.mockResolvedValue(refused(409, "CAPACITY_TOO_LOW"));
		says.products = [{ ...FESTIVAL_TICKET, capacity: 130 }];
		await open(<ProductsPage />);
		await edit("Festivalticket");
		says.products = [{ ...FESTIVAL_TICKET, capacity: 500, sold: 200 }];
		await click(m.admin_tier_remove_item({ number: 3 }));
		await click(m.admin_tier_remove_item({ number: 2 }));
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body.capacity).toBe(500);
		expect(marked()).toEqual([quantity(1)]);
	});

	it("can be deleted while nobody has ordered it", async () => {
		DELETE.mockImplementation(async () => {
			says.products = [FESTIVAL_TICKET];
			return ok(undefined, 204);
		});
		const { queryClient } = await open(<ProductsPage />);
		for (const key of MOVED) queryClient.setQueryData(key, "old");
		expect(
			button(m.admin_delete_item({ name: "Festivalticket" })).hasAttribute(
				"disabled",
			),
		).toBe(true);
		await click(m.admin_delete_item({ name: "Shuttle hin" }));
		expect(DELETE).not.toHaveBeenCalled();
		await click(m.admin_delete());
		expect(DELETE).toHaveBeenCalledExactlyOnceWith(
			"/product/{id}",
			expect.objectContaining({ params: { path: { id: SHUTTLE.id } } }),
		);
		expect(rowsOf(m.admin_tab_products())).toHaveLength(1);
		expectReloaded(queryClient);
	});

	it("is gone as asked when someone else was faster", async () => {
		DELETE.mockResolvedValue(refused(404, "NOT_FOUND"));
		await open(<ProductsPage />);
		await click(m.admin_delete_item({ name: "Shuttle hin" }));
		await click(m.admin_delete());
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("stays when PRODUCT_IN_USE refuses to delete it", async () => {
		DELETE.mockResolvedValue(refused(409, "PRODUCT_IN_USE"));
		await open(<ProductsPage />);
		await click(m.admin_delete_item({ name: "Künstlerticket" }));
		await click(m.admin_delete());
		expect(alertText()).toBe(m.error_product_in_use());
	});
});
