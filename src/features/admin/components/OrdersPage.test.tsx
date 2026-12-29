import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import type { Order } from "../api/orders";
import { OrderSearchProvider } from "../hooks/useOrderSearch";
import {
	answerGet,
	button,
	click,
	EDITION,
	field,
	goTo,
	NOW,
	OPEN_ORDER,
	open,
	PAID_ORDER,
	PAST_EDITION,
	pass,
	resetSays,
	says,
	TRANSFER_ORDER,
	type,
} from "../testing";
import { OrdersPage } from "./OrdersPage";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));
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
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

/** The tab: its search outlives the list while an order's page is open. */
function Tab({ children }: { children: ReactNode }) {
	const [isListOpen, setIsListOpen] = useState(true);
	return (
		<OrderSearchProvider>
			<button type="button" onClick={() => setIsListOpen(!isListOpen)}>
				switch
			</button>
			{isListOpen && children}
		</OrderSearchProvider>
	);
}

async function openList() {
	const view = await open(
		<Tab>
			<OrdersPage />
		</Tab>,
	);
	// The orders are asked for once the editions are there
	await pass();
	return view;
}

const order = (number: number, changes: Partial<Order> = {}): Order => ({
	...OPEN_ORDER,
	id: `66666666-6666-4666-8666-${String(number).padStart(12, "0")}`,
	reference: `GS27-${String(number).padStart(6, "0")}`,
	...changes,
});

function rows() {
	return within(screen.getByRole("table", { name: m.admin_tab_orders() }))
		.getAllByRole("row")
		.slice(1)
		.map((row) =>
			[...row.children].map((cell) =>
				cell.textContent?.replaceAll("\u00a0", " "),
			),
		);
}
const references = () => screen.getAllByRole("link").map((a) => a.textContent);

async function search(text: string) {
	type(m.admin_orders_search(), text);
	await click(m.admin_search_submit());
}

/** The query strings the list was asked with. */
const asked = () =>
	GET.mock.calls
		.filter(([path]) => path === "/edition/{id}/order")
		.map(([, init]) => [init.params.path.id, init.params.query]);

describe("the orders", () => {
	it("are listed with their buyer, status and total, each leading to its page", async () => {
		await openList();
		expect(rows()).toEqual([
			[
				"GS27-7KQ4M901.02.2027, 12:50",
				"Bea Beispielbea@example.com",
				"wartet auf Zahlung",
				"125,00 €",
			],
		]);
		expect(
			screen.getByRole("link", { name: "GS27-7KQ4M9" }).getAttribute("href"),
		).toContain(`/admin/bestellungen/${OPEN_ORDER.id}?`);
	});

	it("show every status, a reserved one with its end", async () => {
		const statuses = [
			"reserved",
			"awaiting_payment",
			"paid",
			"expired",
			"cancelled",
			"refunded",
		] as const;
		says.orders = statuses.map((status, index) => order(index, { status }));
		await openList();
		expect(rows().map(([, , status]) => status)).toEqual([
			"reserviert bis 01.02.2027, 13:20",
			"wartet auf Zahlung",
			"bezahlt",
			"abgelaufen",
			"storniert",
			"Geld zurückgegangen",
		]);
	});

	it("say when the buyer's account is deleted", async () => {
		says.orders = [
			{ ...PAID_ORDER, buyer: { ...PAID_ORDER.buyer, email: null } },
		];
		await openList();
		expect(rows()[0]?.[1]).toBe("Bea BeispielKonto gelöscht");
	});

	it("are there in English", async () => {
		overwriteGetLocale(() => "en");
		await openList();
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Orders",
		);
		expect(rows()[0]?.slice(2)).toEqual(["awaiting payment", "€125.00"]);
	});

	it("come in pages", async () => {
		says.orders = Array.from({ length: 12 }, (_, index) => order(index));
		await openList();
		expect(references()).toHaveLength(10);
		expect(screen.getByText("1–10 von 12")).toBeTruthy();
		expect(button(m.admin_page_prev())).toHaveProperty("disabled", true);

		await click(m.admin_page_next());
		expect(references()).toEqual(["GS27-000010", "GS27-000011"]);
		expect(button(m.admin_page_next())).toHaveProperty("disabled", true);

		await click(m.admin_page_prev());
		expect(references()).toHaveLength(10);
	});

	it("are those of the year the address names", async () => {
		goTo({ year: 2026 });
		await openList();
		expect(asked()).toEqual([[PAST_EDITION.id, { offset: 0, limit: 10 }]]);
		expect(screen.getByText(m.admin_orders_empty())).toBeTruthy();
	});

	it("need an edition first", async () => {
		says.editions = [];
		await openList();
		expect(screen.getByText(m.admin_no_edition())).toBeTruthy();
	});

	it("can be asked for again when they didn't load", async () => {
		says.orders = null;
		await openList();
		expect(screen.getByRole("alert").textContent).toContain(
			m.admin_orders_failed(),
		);
		says.orders = [OPEN_ORDER];
		await click(m.admin_retry());
		expect(references()).toEqual(["GS27-7KQ4M9"]);
	});
});

describe("the orders that wait for a transfer", () => {
	const WAITING = order(3, {
		transferDueDate: "2027-02-15",
		reservedUntil: TRANSFER_ORDER.reservedUntil,
	});
	const filter = async () => {
		fireEvent.click(
			screen.getByRole("checkbox", { name: m.admin_orders_open_transfer() }),
		);
		await pass();
	};

	beforeEach(() => {
		says.orders = [order(1), WAITING];
	});

	it("say until when the buyer can pay", async () => {
		await openList();
		expect(rows().map(([, , status]) => status)).toEqual([
			"wartet auf Zahlung",
			"wartet auf ZahlungÜberweisung bis 15. Februar 2027",
		]);
	});

	it("can be listed alone", async () => {
		await openList();
		await filter();
		expect(references()).toEqual([WAITING.reference]);
		expect(asked().at(-1)).toEqual([
			EDITION.id,
			{ offset: 0, limit: 10, openTransfer: true },
		]);

		await filter();
		expect(references()).toHaveLength(2);
	});

	it("start at their first page, and stay picked with the search and after an order's page", async () => {
		says.orders = Array.from({ length: 12 }, (_, index) =>
			order(index, { transferDueDate: "2027-02-15" }),
		);
		await openList();
		await click(m.admin_page_next());
		await filter();
		expect(screen.getByText("1–10 von 12")).toBeTruthy();

		await search("bea@example.com");
		expect(asked().at(-1)?.[1]).toEqual({
			offset: 0,
			limit: 10,
			search: "bea@example.com",
			openTransfer: true,
		});
		await click("switch");
		await click("switch");
		expect(
			screen.getByRole<HTMLInputElement>("checkbox", {
				name: m.admin_orders_open_transfer(),
			}).checked,
		).toBe(true);
		expect(field(m.admin_orders_search()).value).toBe("bea@example.com");
	});

	it("can be none, of all or of those searched for", async () => {
		says.orders = [order(1)];
		await openList();
		await filter();
		expect(screen.getByText(m.admin_orders_empty_transfer())).toBeTruthy();
		await search("GS27-000001");
		expect(
			screen.getByText(m.admin_orders_none_found_transfer({ year: 2027 })),
		).toBeTruthy();
	});
});

describe("the search", () => {
	beforeEach(() => {
		says.orders = [order(1), order(2), OPEN_ORDER].map((one, index) => ({
			...one,
			buyer: { ...one.buyer, email: `buyer${index}@example.com` },
			lines: index === 2 ? one.lines : [],
		}));
	});

	it.each([
		["a reference", " GS27-000002 ", ["GS27-000002"]],
		["the buyer's address", "buyer0@example.com", ["GS27-000001"]],
		["a holder's address", "hanno@example.com", ["GS27-7KQ4M9"]],
	])("finds %s", async (_what, text, found) => {
		await openList();
		await search(text);
		expect(references()).toEqual(found);
		expect(asked().at(-1)).toEqual([
			EDITION.id,
			{ offset: 0, limit: 10, search: text.trim() },
		]);
	});

	it("says when there's nothing, and lists all orders once it's empty", async () => {
		await openList();
		await search("vera");
		expect(
			screen.getByText(m.admin_orders_none_found({ year: 2027 })),
		).toBeTruthy();
		await search("");
		expect(references()).toHaveLength(3);
	});

	it("never shows the rows of the search before", async () => {
		await openList();
		GET.mockImplementation(() => new Promise(() => {}));
		await search("GS27-000002");
		expect(screen.queryByRole("table")).toBeNull();
		expect(screen.getByText(m.state_loading())).toBeTruthy();
	});

	it("asks again when it's sent unchanged", async () => {
		await openList();
		await search("GS27-000009");
		says.orders = [order(9)];
		await click(m.admin_search_submit());
		expect(references()).toEqual(["GS27-000009"]);
	});

	it("says that its rows may be old when it couldn't ask again", async () => {
		await openList();
		await search("GS27-000002");
		says.orders = null;
		await click(m.admin_search_submit());
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
		expect(references()).toEqual(["GS27-000002"]);

		// Also while it asks once more
		GET.mockImplementation(() => new Promise(() => {}));
		await click(m.admin_search_submit());
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
	});

	it("starts at the first page", async () => {
		says.orders = Array.from({ length: 12 }, (_, index) => order(index));
		await openList();
		await click(m.admin_page_next());
		await search("bea@example.com");
		expect(screen.getByText("1–10 von 12")).toBeTruthy();
	});

	it("isn't in the page's address, nor kept by the browser", async () => {
		const address = window.location.href;
		await openList();
		await search("buyer0@example.com");
		expect(window.location.href).toBe(address);
		const input = field(m.admin_orders_search());
		expect(input.autocomplete).toBe("off");
		// Without a name, not even the browser's own submit could put it there
		expect(input.name).toBe("");
	});

	it("is still there after an order's page, with the list's page", async () => {
		says.orders = Array.from({ length: 12 }, (_, index) => order(index));
		await openList();
		await search("bea@example.com");
		await click(m.admin_page_next());
		await click("switch");
		await click("switch");
		expect(field(m.admin_orders_search()).value).toBe("bea@example.com");
		expect(references()).toEqual(["GS27-000010", "GS27-000011"]);
	});

	it("goes along to another year, which starts at its first page", async () => {
		says.orders = Array.from({ length: 12 }, (_, index) => order(index));
		await openList();
		await search("bea@example.com");
		await click(m.admin_page_next());
		fireEvent.change(screen.getByLabelText(m.admin_edition()), {
			target: { value: "2026" },
		});
		await pass();
		expect(asked().at(-1)).toEqual([
			PAST_EDITION.id,
			{ offset: 0, limit: 10, search: "bea@example.com" },
		]);
	});
});
