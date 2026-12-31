import { focusManager, onlineManager, useQuery } from "@tanstack/react-query";
import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	accountKeys,
	accountQueryOptions,
} from "#/features/account/api/account";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { editionKeys } from "../api/editions";
import type { ProductSales, TierSales } from "../api/sales";
import {
	ARTIST_SALES,
	answerGet,
	click,
	EDITION,
	FESTIVAL_SALES,
	goTo,
	lost,
	NOW,
	open,
	PAST_EDITION,
	pass,
	refused,
	resetSays,
	says,
	type,
} from "../testing";
import { SalesPage } from "./SalesPage";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<object>()),
	...(await import("../testing")).fakeRouter,
}));

// And a moment for the answer
const MINUTE = 60_010;
const deviceZone = process.env.TZ;

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	resetSays();
	goTo({});
	GET.mockReset().mockImplementation(answerGet);
});
afterEach(() => {
	cleanup();
	focusManager.setFocused(undefined);
	onlineManager.setOnline(true);
	vi.useRealTimers();
	if (deviceZone === undefined) delete process.env.TZ;
	else process.env.TZ = deviceZone;
});

// Intl's spaces don't break
const textOf = (element: Element) =>
	element.textContent?.replaceAll(/[\u00a0\u202f]/g, " ") ?? "";

/** The cells' text of a table's rows, without its head. */
const rowsOf = (label: string) =>
	within(screen.getByRole("table", { name: label }))
		.getAllByRole("row")
		.slice(1)
		.map((row) => [...row.children].map(textOf));
const products = () => rowsOf(m.admin_sales_products());
const days = () => rowsOf(m.admin_sales_days());

/** The edition's sums, by label. */
const totals = () =>
	Object.fromEntries(
		screen
			.getAllByRole("term")
			.map((term) => [
				textOf(term),
				term.nextElementSibling && textOf(term.nextElementSibling),
			]),
	);

/** How far each bar of a table is filled, a tier's first with what's sold, then with what's held. */
const barsOf = (label: string) =>
	[
		...screen
			.getByRole("table", { name: label })
			.querySelectorAll<HTMLElement>("[aria-hidden=true]"),
	].map((bar) =>
		[...bar.children].map((part) => (part as HTMLElement).style.width),
	);

const sell = (...sold: ProductSales[]) => {
	says.sales = { products: sold, partlyRefundedCents: 0 };
};
const withTiers = (...tiers: TierSales[]) => sell({ ...FESTIVAL_SALES, tiers });
const salesAsked = () =>
	GET.mock.calls.filter(([path]) => path === "/edition/{id}/sales").length;
const answerSales = (answer: () => unknown) =>
	GET.mockImplementation(async (path: string, init) =>
		path === "/edition/{id}/sales" ? answer() : answerGet(path, init),
	);

describe("the products", () => {
	it("say what's sold, held, brought in and refunded, hidden and unsold ones too", async () => {
		await open(<SalesPage />);
		expect(products().map((cells) => cells.slice(0, 5))).toEqual([
			["FestivalticketTicket", "120 von 500", "3", "9.600,00 €", "2160,00 €"],
			[
				"KünstlerticketTicket · verborgen",
				"0, kein eigenes Limit",
				"0",
				"0,00 €",
				"—",
			],
		]);
	});

	it("say how far each price tier is used up", async () => {
		await open(<SalesPage />);
		expect(products()[0]?.[5]).toBe(
			"80,00 € 120 von 150Reserviert: 3100,50 € 0 von 200120,00 € 0, ohne feste Anzahl",
		);
		// The last one has no number to draw a bar to
		expect(barsOf(m.admin_sales_products())).toEqual([["80%", "2%"], []]);
	});

	it("can have a last tier above its number", async () => {
		withTiers({ priceCents: 8000, quantity: 100, sold: 101, held: 2 });
		await open(<SalesPage />);
		expect(products()[0]?.[5]).toBe("80,00 € 101 von 100Reserviert: 2");
		expect(barsOf(m.admin_sales_products())[0]?.[0]).toBe("100%");
	});

	it("are none before the first is created", async () => {
		sell();
		await open(<SalesPage />);
		expect(screen.getByText(m.admin_products_empty())).toBeTruthy();
		expect(screen.getByText(m.admin_sales_days_empty())).toBeTruthy();
	});
});

describe("the edition's money", () => {
	it("takes what went back in part off once, and what went back in full not at all", async () => {
		await open(<SalesPage />);
		expect(totals()).toEqual({
			Umsatz: "9.600,00 €",
			"Teilweise zurückgegangen": "40,00 €",
			"Vom Umsatz geblieben": "9.560,00 €",
			"Ganz zurückgegangen": "160,00 €",
		});
	});

	it("is that of all products", async () => {
		sell(FESTIVAL_SALES, {
			...ARTIST_SALES,
			revenueCents: 100,
			refundedCents: 5,
		});
		await open(<SalesPage />);
		expect(totals()).toMatchObject({
			Umsatz: "9.601,00 €",
			"Ganz zurückgegangen": "160,05 €",
		});
	});

	it("explains both kinds of refund, and the day they count on", async () => {
		await open(<SalesPage />);
		for (const text of [
			m.admin_sales_partly_hint(),
			m.admin_sales_refunded_hint(),
			m.admin_sales_products_intro(),
			m.admin_sales_days_intro(),
		]) {
			expect(screen.getByText(text)).toBeTruthy();
		}
	});
});

describe("the days", () => {
	it.each([
		"America/Los_Angeles",
		"Pacific/Auckland",
	])("are Berlin's, those without a sale too, on a device in %s", async (zone) => {
		process.env.TZ = zone;
		await open(<SalesPage />);
		expect(days()).toEqual([
			["Mo., 1. Feb. 2027", "0", "0,00 €", "—"],
			["So., 31. Jan. 2027", "0", "0,00 €", "—"],
			[
				"Sa., 30. Jan. 2027",
				"20 × Festivalticket",
				"1.600,00 €",
				"2 × Festivalticket160,00 €",
			],
			["Fr., 29. Jan. 2027", "0", "0,00 €", "—"],
			["Do., 28. Jan. 2027", "100 × Festivalticket", "8.000,00 €", "—"],
		]);
	});

	it("name what was sold, not only how much, and keep a day whose sales all went back", async () => {
		sell(
			{
				...FESTIVAL_SALES,
				days: [
					{
						date: "2027-02-01",
						sold: 0,
						revenueCents: 0,
						refunded: 1,
						refundedCents: 8000,
					},
				],
			},
			{
				...ARTIST_SALES,
				days: [
					{
						date: "2027-02-01",
						sold: 2,
						revenueCents: 0,
						refunded: 0,
						refundedCents: 0,
					},
				],
			},
		);
		await open(<SalesPage />);
		expect(days()).toEqual([
			[
				"Mo., 1. Feb. 2027",
				"2 × Künstlerticket",
				"0,00 €",
				"1 × Festivalticket80,00 €",
			],
		]);
	});

	it("are drawn against the best one", async () => {
		await open(<SalesPage />);
		expect(barsOf(m.admin_sales_days())).toEqual([
			[],
			[],
			["20%"],
			[],
			["100%"],
		]);
	});

	it("end with the festival once it's over", async () => {
		vi.setSystemTime(Date.parse("2027-12-01T12:00:00Z"));
		goTo({ year: 2027 });
		await open(<SalesPage />);
		expect(days()[0]?.[0]).toBe("So., 15. Aug. 2027");
	});

	it("are the newest 30 until all are asked for", async () => {
		vi.setSystemTime(Date.parse("2027-03-31T12:00:00Z"));
		await open(<SalesPage />);
		expect(days()).toHaveLength(30);
		expect(days()[0]?.[0]).toBe("Mi., 31. März 2027");
		await click("Alle 63 Tage zeigen");
		expect(days()).toHaveLength(63);
		expect(days().at(-1)?.[0]).toBe("Do., 28. Jan. 2027");
		await click("Nur die neuesten 30 Tage zeigen");
		expect(days()).toHaveLength(30);
	});
});

it("is there in English", async () => {
	overwriteGetLocale(() => "en");
	await open(<SalesPage />);
	expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Sales");
	expect(totals()).toMatchObject({
		Revenue: "€9,600.00",
		"Partly paid back": "€40.00",
	});
	expect(products()[0]?.slice(0, 2)).toEqual([
		"Festival ticketTicket",
		"120 of 500",
	]);
	expect(days()[2]?.slice(1)).toEqual([
		"20 × Festival ticket",
		"€1,600.00",
		"2 × Festival ticket€160.00",
	]);
});

describe("the year", () => {
	it("is the one picked, with nothing left of the other's figures", async () => {
		await open(<SalesPage />);
		let answer = () => {};
		answerSales(
			() =>
				new Promise((resolve) => {
					answer = () =>
						resolve({
							data: { products: [], partlyRefundedCents: 700 },
							response: new Response(null),
						});
				}),
		);
		type(m.admin_edition(), "2026");
		await pass();
		expect(GET.mock.calls.at(-1)?.[1].params.path).toEqual({
			id: PAST_EDITION.id,
		});
		// While it loads, the route shows its pending page
		expect(screen.queryByRole("table")?.closest("[style]")).not.toBeNull();
		answer();
		await pass();
		expect(totals()).toMatchObject({ "Teilweise zurückgegangen": "7,00 €" });
		expect(products()).toEqual([[m.admin_products_empty()]]);
	});

	it("needs a festival", async () => {
		says.editions = [];
		await open(<SalesPage />);
		expect(screen.getByText(m.admin_no_edition())).toBeTruthy();
	});
});

describe("the figures", () => {
	it("load again every minute, and the day changes with them", async () => {
		vi.setSystemTime(Date.parse("2027-02-01T22:59:30Z"));
		await open(<SalesPage />);
		expect(days()[0]?.[0]).toBe("Mo., 1. Feb. 2027");
		sell({ ...FESTIVAL_SALES, held: 7 });
		await pass(MINUTE);
		expect(products()[0]?.[2]).toBe("7");
		expect(days()[0]?.[0]).toBe("Di., 2. Feb. 2027");
	});

	it("load again on coming back to the tab, and not while it's hidden", async () => {
		await open(<SalesPage />);
		act(() => focusManager.setFocused(false));
		await pass(5 * MINUTE);
		expect(salesAsked()).toBe(1);
		sell({ ...FESTIVAL_SALES, held: 7 });
		act(() => focusManager.setFocused(true));
		await pass();
		expect(products()[0]?.[2]).toBe("7");
	});

	it("stay when loading again fails, and are said to be old until it works", async () => {
		await open(<SalesPage />);
		expect(screen.queryByRole("alert")).toBeNull();
		answerSales(lost);
		await pass(MINUTE);
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
		expect(products()).toHaveLength(2);
		GET.mockImplementation(answerGet);
		await pass(MINUTE);
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("are said to be old from the first failed try on", async () => {
		const { queryClient } = await open(<SalesPage />);
		queryClient.setDefaultOptions({ queries: { retry: 3 } });
		// The page takes the new default on with its next render
		await pass(MINUTE);
		answerSales(lost);
		await pass(MINUTE);
		expect(
			queryClient.getQueryState(editionKeys.sales(EDITION.id)),
		).toMatchObject({ status: "success", fetchStatus: "fetching" });
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
		expect(products()).toHaveLength(2);
	});

	it("are said to be old without a connection, until it's back", async () => {
		await open(<SalesPage />);
		act(() => onlineManager.setOnline(false));
		await pass(MINUTE);
		expect(salesAsked()).toBe(1);
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
		act(() => onlineManager.setOnline(true));
		await pass();
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("say nothing of days since the last answer", async () => {
		vi.setSystemTime(Date.parse("2027-02-01T22:59:30Z"));
		await open(<SalesPage />);
		answerSales(lost);
		await pass(MINUTE);
		expect(salesAsked()).toBe(2);
		expect(days()[0]?.[0]).toBe("Mo., 1. Feb. 2027");
	});

	it("are gone after a 403, also when the next try fails otherwise, until it's allowed again", async () => {
		const { queryClient } = await open(<SalesPage />);
		queryClient.setQueryData(accountKeys.session, { id: "a" });
		const expectNothing = () => {
			expect(screen.getByRole("alert").textContent).toBe(m.error_forbidden());
			expect(screen.queryByRole("table")).toBeNull();
			expect(screen.queryByRole("term")).toBeNull();
		};
		const comeBack = async () => {
			act(() => focusManager.setFocused(false));
			act(() => focusManager.setFocused(true));
			await pass();
		};
		answerSales(() => refused(403, "FORBIDDEN"));
		await pass(MINUTE);
		expectNothing();
		// The next page goes by the account as it is now
		expect(queryClient.getQueryState(accountKeys.session)?.isInvalidated).toBe(
			true,
		);
		expect(queryClient.getQueryData(editionKeys.sales(EDITION.id))).toBeNull();

		const asked = salesAsked();
		await pass(5 * MINUTE);
		expect(salesAsked()).toBe(asked);

		answerSales(() => refused(503, "UNAVAILABLE"));
		await comeBack();
		expect(salesAsked()).toBeGreaterThan(asked);
		expectNothing();

		GET.mockImplementation(answerGet);
		await comeBack();
		expect(products()).toHaveLength(2);
	});

	it("of the other years are gone after a 403, too", async () => {
		const { queryClient } = await open(<SalesPage />);
		type(m.admin_edition(), "2026");
		await pass();
		answerSales(() => refused(403, "FORBIDDEN"));
		await pass(MINUTE);
		for (const { id } of [EDITION, PAST_EDITION]) {
			expect(queryClient.getQueryData(editionKeys.sales(id))).toBeNull();
		}
		// What else the admin area has loaded stays, as on its other pages
		expect(queryClient.getQueryData(editionKeys.list)).toBeTruthy();
	});

	it("leave the page and the cache when the session ends", async () => {
		// As the signed-in pages' layout does it, which goes to the login
		const SignedIn = () => {
			const { data } = useQuery({ ...accountQueryOptions, enabled: false });
			return data === null ? null : <SalesPage />;
		};
		const { queryClient } = await open(<SignedIn />);
		expect(products()).toHaveLength(2);
		answerSales(() => refused(401, "UNAUTHENTICATED"));
		await pass(MINUTE);
		expect(screen.queryByRole("table")).toBeNull();
		expect(
			queryClient.getQueryData(editionKeys.sales(EDITION.id)),
		).toBeUndefined();
	});
});
