import { focusManager } from "@tanstack/react-query";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "#/features/account/api/account";
import { ORDER_STATUS_LABELS } from "#/features/admin/lib/labels";
import {
	click,
	lost,
	NOW,
	ok,
	open,
	pass,
	refused,
} from "#/features/admin/testing";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import type { AccountOrder } from "../types";
import { AccountOrdersPage } from "./AccountOrdersPage";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const VERA: Account = {
	id: "vera",
	email: "vera@example.com",
	firstName: "Vera",
	lastName: "Visitor",
	locale: "de",
	role: "visitor",
};
const PAID: AccountOrder = {
	reference: "GS27-VERA02",
	editionYear: 2027,
	status: "paid",
	totalCents: 9000,
	reservedUntil: "2027-01-10T12:30:00.000Z",
	transferDueDate: null,
	createdAt: "2027-01-10T12:00:00.000Z",
	lines: [
		{
			productId: "festival-ticket",
			productName: { de: "Festivalticket", en: "Festival ticket" },
			unitPriceCents: 4500,
			vatRateBp: 700,
			holders: [
				{
					firstName: "Vera",
					lastName: "Visitor",
					email: null,
					shift: {
						id: "shift",
						name: { de: "Ausschank", en: "Serving drinks" },
						teamName: { de: "Bar", en: "Bar crew" },
						startsAt: "2027-08-13T16:00:00.000Z",
						endsAt: "2027-08-13T20:00:00.000Z",
					} as never,
					ticket: { code: "VERA00000001", status: "valid" } as never,
				},
				{
					firstName: "Nora",
					lastName: "Neu",
					email: "nora@example.com",
					shift: null,
					ticket: { code: "NORA00000001", status: "cancelled" } as never,
				},
			],
		},
	],
};

let session: Account | null = VERA;
let list: () => unknown;

const card = ({ reference }: AccountOrder = PAID) =>
	screen.getByRole("article", { name: reference }).textContent;

async function openWith(order: Partial<AccountOrder>) {
	list = () => ok([{ ...PAID, ...order }]);
	await open(<AccountOrdersPage />);
}

beforeEach(() => {
	overwriteGetLocale(() => "de");
	vi.useFakeTimers({ now: NOW });
	session = VERA;
	list = () => ok([PAID]);
	GET.mockReset().mockImplementation(async (path: string) => {
		if (!session) return refused(401, "UNAUTHENTICATED");
		if (path === "/account") return ok(session);
		if (path === "/account/order") return list();
		throw new Error(`unexpected GET ${path}`);
	});
});
afterEach(() => {
	cleanup();
	focusManager.setFocused(undefined);
	vi.useRealTimers();
});

describe("the account's orders", () => {
	it("shows what was ordered and who each ticket is for now", async () => {
		await open(<AccountOrdersPage />);

		expect(card()).toContain(ORDER_STATUS_LABELS.paid());
		expect(card()).toContain("90,00");
		expect(card()).toContain("2 × Festivalticket, 45,00");
		expect(card()).toContain("Vera Visitor · Ausschank");
		expect(card()).toContain(
			`Nora Neu · nora@example.com · ${m.ticket_cancelled_title()}`,
		);
		// Codes are for the tickets' page, one at a time
		expect(card()).not.toMatch(/0000000/);
	});

	it.each([
		["paid", null],
		["expired", null],
		["cancelled", null],
		["refunded", null],
	] as const)("asks for no money for an order that is %s", async (status, transferDueDate) => {
		await openWith({ status, transferDueDate });

		expect(card()).not.toContain(m.account_order_own_page());
	});

	it("says how long an unpaid one is held, and where it can be paid", async () => {
		await openWith({
			status: "reserved",
			reservedUntil: "2027-02-01T12:30:00.000Z",
		});

		expect(card()).toMatch(/Reserviert bis .*13:30/);
		expect(card()).toContain(m.account_order_own_page());
	});

	it("says until when to transfer the money", async () => {
		await openWith({
			status: "awaiting_payment",
			// Its last day isn't over
			transferDueDate: "2027-02-01",
		});

		expect(card()).toMatch(/Überweisen bis .*1\. Februar/);
		expect(card()).toContain(m.account_order_own_page());
	});

	it("doesn't ask for a transfer whose day is over", async () => {
		await openWith({
			status: "awaiting_payment",
			transferDueDate: "2027-01-31",
		});

		expect(card()).toMatch(/Die Frist für deine Überweisung war .*31\. Januar/);
		expect(card()).not.toContain("Überweisen bis");
		expect(card()).not.toContain(m.account_order_own_page());
	});

	it("says so when there's none", async () => {
		list = () => ok([]);
		await open(<AccountOrdersPage />);

		expect(document.body.textContent).toContain(m.account_orders_empty());
	});

	it("says why it can't list them, and tries again", async () => {
		list = lost;
		await open(<AccountOrdersPage />);
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());

		list = () => ok([PAID]);
		await click(m.ticket_retry());
		expect(card()).toBeDefined();
	});

	it("shows only those of whoever is signed in now", async () => {
		const { queryClient } = await open(<AccountOrdersPage />);
		const comeBack = async () => {
			focusManager.setFocused(false);
			await pass();
			focusManager.setFocused(true);
			await pass();
		};
		session = { ...VERA, id: "anna", email: "anna@example.com" };
		const annas = { ...PAID, reference: "GS27-ANNA01", lines: [] };
		list = () => ok([annas]);
		await comeBack();
		expect(screen.getAllByRole("article")).toHaveLength(1);
		expect(card(annas)).toBeDefined();
		expect(JSON.stringify(queryClient.getQueriesData({}))).not.toContain(
			PAID.reference,
		);

		session = null;
		await comeBack();
		expect(screen.queryByRole("article")).toBeNull();
	});
});
