import { onlineManager, type QueryClient } from "@tanstack/react-query";
import { isNotFound } from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	screen,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetAccount } from "#/features/account/api/account";
import { shopKeys } from "#/features/shop/api/shop";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { editionKeys } from "../api/editions";
import {
	ensureOrder,
	type Order,
	type OrderMail,
	type OrderPayment,
	orderKeys,
	type PaymentRefund,
} from "../api/orders";
import { userKeys } from "../api/users";
import {
	answerGet,
	button,
	CONFIRMATION,
	click,
	EDITION,
	field,
	goTo,
	lost,
	marked,
	NOW,
	OPEN_ORDER,
	ok,
	open,
	PAID_ORDER,
	pass,
	pathParams,
	refused,
	resetSays,
	says,
	TRANSFER_ORDER,
	type,
} from "../testing";
import { OrderDetailPage } from "./OrderDetailPage";
import { OrderMissing } from "./OrderMissing";

const { GET, POST } = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<object>()),
	...(await import("../testing")).fakeRouter,
}));

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	resetSays();
	goTo({});
	pathParams.orderId = OPEN_ORDER.id;
	sessionStorage.clear();
	GET.mockReset().mockImplementation(answerGet);
	POST.mockReset();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

const LIST_KEY = [
	...editionKeys.orders(EDITION.id),
	{ search: "", openTransfer: false, offset: 0 },
];

async function show(order: Order) {
	says.orders = [order];
	const view = await open(<OrderDetailPage />);
	// The editions are asked for once the order is there
	await pass();
	return view;
}

const plain = (element: Element) =>
	element.textContent?.replaceAll(/[\u00a0\u202f]/g, " ");

function rowsOf(label: string) {
	return within(screen.getByRole("table", { name: label }))
		.getAllByRole("row")
		.slice(1)
		.map((row) => [...row.children].map(plain));
}

/** What the page says at the top, by its label. */
const fact = (label: string) => {
	const value = screen.getByText(label, { selector: "dt" }).nextElementSibling;
	return value && plain(value);
};

describe("an order", () => {
	it("shows its buyer, lines, holders and shifts before it's paid", async () => {
		await show(OPEN_ORDER);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"GS27-7KQ4M9",
		);
		expect(fact(m.admin_col_status())).toBe("wartet auf Zahlung");
		expect(fact(m.admin_order_total())).toBe("125,00 €");
		expect(fact(m.admin_order_buyer())).toBe("Bea Beispielbea@example.com");
		expect(rowsOf("Festivalticket")).toEqual([
			[
				"Hanno Halterhanno@example.com",
				"AusschankDo., 12.08., 18:00–22:00",
				"kein Ticket",
			],
		]);
		expect(rowsOf("Tagesticket")).toEqual([
			["Bea Beispielgeht an die Käufer:in", "keine Schicht", "kein Ticket"],
		]);
		expect(screen.getByText(m.admin_payments_empty())).toBeTruthy();
	});

	it("shows its tickets, payment and the admin who recorded it", async () => {
		await show(PAID_ORDER);
		expect(rowsOf("Festivalticket")[0]?.[2]).toBe("7KQ4M9XR2TPAgültig");
		expect(rowsOf("Tagesticket")[0]).toEqual([
			`Bea Beispiel${m.admin_order_ticket_no_address()}`,
			"keine Schicht",
			"B3WN8HCD5EFGgültig",
		]);
		expect(rowsOf(m.admin_payments())).toEqual([
			["125,00 €Bar oder Überweisung", "eingegangen", "01.02.2027, 13:00", "—"],
		]);
		expect(rowsOf(m.admin_history())).toEqual([
			["01.02.2027, 12:50", "wartet auf Zahlung", "—"],
			["01.02.2027, 13:00", "bezahlt", "Ada Admin"],
		]);
	});

	it("is there in English", async () => {
		overwriteGetLocale(() => "en");
		await show(PAID_ORDER);
		expect(fact("Status")).toBe("paid");
		expect(rowsOf("Festival ticket")[0]?.[2]).toBe("7KQ4M9XR2TPAvalid");
	});

	it("leads back to the list of its year", async () => {
		await show(OPEN_ORDER);
		expect(
			screen
				.getByRole("link", { name: m.admin_back_to_orders() })
				.getAttribute("href"),
		).toBe('/admin/bestellungen?{"year":2027}');
	});

	it("says which accounts are deleted", async () => {
		const [ordered, paid] = PAID_ORDER.history;
		if (!ordered || !paid?.changedBy) throw new Error("no history");
		await show({
			...PAID_ORDER,
			buyer: { ...PAID_ORDER.buyer, email: null },
			history: [
				ordered,
				{
					...paid,
					changedBy: { ...paid.changedBy, firstName: null, lastName: null },
				},
			],
		});
		expect(fact(m.admin_order_buyer())).toBe("Bea BeispielKonto gelöscht");
		expect(rowsOf(m.admin_history())[1]?.[2]).toBe(m.admin_history_unnamed());
	});

	it("that doesn't exist, or whose id isn't one, is missing", async () => {
		says.orders = [];
		const { queryClient } = getContext();
		const missing = await ensureOrder(queryClient, OPEN_ORDER.id).catch(
			(error: unknown) => error,
		);
		expect(isNotFound(missing)).toBe(true);

		GET.mockImplementation(async (path: string) =>
			path === "/order/{id}"
				? refused(400, "VALIDATION_FAILED", ["id"])
				: answerGet(path),
		);
		const invalid = await ensureOrder(queryClient, "x").catch(
			(error: unknown) => error,
		);
		expect(isNotFound(invalid)).toBe(true);

		await open(<OrderMissing />);
		expect(screen.getByText(m.admin_order_missing())).toBeTruthy();
		expect(
			screen.getByRole("link", { name: m.admin_back_to_orders() }),
		).toBeTruthy();
	});

	it("shows both lines of a product whose tickets cross a price tier", async () => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		const [line] = OPEN_ORDER.lines;
		if (!line) throw new Error("no line");
		await show({
			...OPEN_ORDER,
			lines: [line, { ...line, unitPriceCents: 10_050 }],
		});
		expect(
			screen.getAllByRole("table", { name: "Festivalticket" }),
		).toHaveLength(2);
		// React's complaint about two equal keys
		expect(logged).not.toHaveBeenCalled();
		logged.mockRestore();
	});

	it("that didn't load isn't said to be missing", async () => {
		says.orders = null;
		const { queryClient } = getContext();
		queryClient.setDefaultOptions({ queries: { retry: false } });
		const failed = await ensureOrder(queryClient, OPEN_ORDER.id).catch(
			(error: unknown) => error,
		);
		expect(failed).toMatchObject({ code: "UNAVAILABLE" });
	});
});

describe("money that went back", () => {
	const MOVED = "2027-02-03T10:00:00.000Z";
	const refund = (changes: Partial<PaymentRefund>): PaymentRefund => ({
		kind: "automatic",
		reason: null,
		status: "refunded",
		amountCents: 12_500,
		movedAt: MOVED,
		cameBackAt: null,
		...changes,
	});
	const online = (refunds: PaymentRefund[]): OrderPayment => ({
		id: "99999999-9999-4999-8999-222222222222",
		method: "mollie",
		status: "paid",
		amountCents: 12_500,
		paidAt: "2027-02-01T12:05:00.000Z",
		dueDate: null,
		refunds,
	});
	const stateOf = () => rowsOf(m.admin_payments())[0]?.slice(1);

	it("doesn't make the order look paid that it never paid", async () => {
		await show({
			...OPEN_ORDER,
			status: "expired",
			payments: [online([refund({ reason: "sold_out" })])],
		});
		expect(fact(m.admin_col_status())).toBe("abgelaufen");
		expect(stateOf()).toEqual([
			"zurückgegangenhat die Bestellung nicht bezahlt",
			"01.02.2027, 13:05",
			"Automatische Erstattung: 125,00 €zurückgegangen am 03.02.2027, 11:00Es war nicht mehr alles frei.Davon noch bei uns: 0,00 €",
		]);
	});

	it("is a chargeback by the bank, with its tickets cancelled", async () => {
		await show({
			...PAID_ORDER,
			status: "refunded",
			lines: PAID_ORDER.lines.map((line) => ({
				...line,
				holders: line.holders.map((holder) => ({
					...holder,
					shift: null,
					ticket: holder.ticket && { ...holder.ticket, status: "cancelled" },
				})),
			})),
			payments: [online([refund({ kind: "chargeback" })])],
		});
		expect(fact(m.admin_col_status())).toBe("Geld zurückgegangen");
		expect(rowsOf("Festivalticket")[0]?.slice(1)).toEqual([
			"keine Schicht",
			"7KQ4M9XR2TPAstorniert",
		]);
		expect(stateOf()?.[2]).toContain("Rückbuchung durch die Bank: 125,00 €");
	});

	it("is with us again after a reversed chargeback", async () => {
		await show({
			...PAID_ORDER,
			payments: [
				online([
					refund({
						kind: "chargeback",
						status: "failed",
						cameBackAt: "2027-02-10T10:00:00.000Z",
					}),
				]),
			],
		});
		expect(stateOf()).toEqual([
			"eingegangen",
			"01.02.2027, 13:05",
			"Rückbuchung durch die Bank: 125,00 €zurückgegangen am 03.02.2027, 11:00, zurückgekommen am 10.02.2027, 11:00Davon noch bei uns: 125,00 €",
		]);
	});

	it("is gone although our refund was called off for a chargeback", async () => {
		await show({
			...PAID_ORDER,
			status: "refunded",
			payments: [
				online([
					refund({
						status: "cancelled",
						reason: "order_cancelled",
						movedAt: null,
					}),
					refund({ kind: "chargeback" }),
				]),
			],
		});
		expect(stateOf()?.[0]).toBe("zurückgegangen");
		expect(stateOf()?.[2]).toBe(
			`Automatische Erstattung: 125,00 €${m.admin_refund_called_off()}Die Bestellung war schon storniert.` +
				"Rückbuchung durch die Bank: 125,00 €zurückgegangen am 03.02.2027, 11:00Davon noch bei uns: 0,00 €",
		);
	});

	it("may be on its way although only our called-off refund is there", async () => {
		await show({
			...OPEN_ORDER,
			status: "cancelled",
			payments: [online([refund({ status: "cancelled", movedAt: null })])],
		});
		expect(stateOf()?.[2]).toContain("Schau zuerst bei Mollie nach");
	});

	it("didn't go back when a refund failed", async () => {
		await show({
			...PAID_ORDER,
			payments: [
				online([refund({ kind: "manual", status: "failed", movedAt: null })]),
			],
		});
		expect(stateOf()?.[2]).toBe(
			"Erstattung von Hand bei Mollie: 125,00 €nicht ausgeführtDavon noch bei uns: 125,00 €",
		);
	});

	it("can be more than what came in", async () => {
		await show({
			...PAID_ORDER,
			status: "refunded",
			payments: [online([refund({}), refund({ kind: "chargeback" })])],
		});
		expect(stateOf()?.[2]).toMatch(/Davon noch bei uns: -125,00 €$/);
	});

	it("is only a part of it, or still on its way", async () => {
		await show({
			...PAID_ORDER,
			payments: [
				online([
					refund({ kind: "manual", amountCents: 2500 }),
					refund({
						kind: "manual",
						status: "queued",
						amountCents: 1000,
						movedAt: null,
					}),
				]),
			],
		});
		expect(stateOf()?.[0]).toBe("zum Teil zurückgegangen");
		expect(stateOf()?.[2]).toBe(
			"Erstattung von Hand bei Mollie: 25,00 €zurückgegangen am 03.02.2027, 11:00" +
				"Erstattung von Hand bei Mollie: 10,00 €noch unterwegsDavon noch bei uns: 100,00 €",
		);
	});
});

describe("recording a payment", () => {
	const submitName = /eintragen$/;
	const submit = async () => {
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: submitName,
			}),
		);
		await pass();
	};
	async function openDialog(order: Order = OPEN_ORDER) {
		const view = await show(order);
		await click(m.admin_record_payment());
		return view;
	}
	/** The API records it, and says so from now on. */
	const records = (saved: Order = PAID_ORDER) => {
		says.orders = [saved];
		return ok(structuredClone(saved));
	};
	const alertText = () => screen.getByRole("alert").textContent;

	it("names the order, the buyer and the amount", async () => {
		await openDialog();
		const dialog = screen.getByRole("dialog");
		expect(dialog.textContent).toContain("GS27-7KQ4M9");
		expect(dialog.textContent).toContain("bea@example.com");
		expect(
			plain(within(dialog).getByRole("button", { name: submitName })),
		).toBe("125,00 € eintragen");
	});

	it("takes the API's now, and shows the paid order", async () => {
		await openDialog();
		POST.mockImplementation(async () => records());
		await submit();
		expect(POST.mock.calls).toEqual([
			[
				"/order/{id}/payment",
				{
					params: { path: { id: OPEN_ORDER.id } },
					body: { paidAt: undefined },
					signal: expect.any(AbortSignal),
				},
			],
		]);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.getByRole("status").textContent).toBe(
			m.admin_record_payment_done({ email: "bea@example.com" }),
		);
		expect(fact(m.admin_col_status())).toBe("bezahlt");
		expect(rowsOf("Festivalticket")[0]?.[2]).toBe("7KQ4M9XR2TPAgültig");
		expect(
			screen.queryByRole("button", { name: m.admin_record_payment() }),
		).toBeNull();
	});

	it("says that nobody gets a mail when the buyer's account is deleted", async () => {
		const buyer = { ...OPEN_ORDER.buyer, email: null };
		await openDialog({ ...OPEN_ORDER, buyer });
		POST.mockImplementation(async () => records({ ...PAID_ORDER, buyer }));
		await submit();
		expect(screen.getByRole("status").textContent).toBe(
			m.admin_record_payment_done_no_mail(),
		);
	});

	it("sends when the money came in, on Berlin's clocks", async () => {
		await openDialog();
		POST.mockImplementation(async () => records());
		type(m.admin_paid_at(), "2027-02-01T12:55");
		await submit();
		expect(POST.mock.calls[0]?.[1].body).toEqual({
			paidAt: "2027-02-01T11:55:00.000Z",
		});
	});

	it("doesn't send a time before the order, or one that doesn't exist", async () => {
		await openDialog();
		type(m.admin_paid_at(), "2026-02-01T12:55");
		await submit();
		expect(marked()).toEqual([m.admin_paid_at()]);
		expect(screen.getByText(m.admin_paid_at_before_order())).toBeTruthy();
		type(m.admin_paid_at(), "2027-03-28T02:30");
		expect(screen.getByText(m.admin_time_skipped())).toBeTruthy();
		await submit();
		expect(POST).not.toHaveBeenCalled();
	});

	it("leaves it to the API whether a time is in the future", async () => {
		await openDialog();
		POST.mockResolvedValue(refused(400, "VALIDATION_FAILED"));
		type(m.admin_paid_at(), "2027-02-01T14:00");
		await submit();
		expect(marked()).toEqual([m.admin_paid_at()]);
		expect(screen.getByText(m.admin_paid_at_future())).toBeTruthy();
		expect(field(m.admin_paid_at()).value).toBe("2027-02-01T14:00");
		type(m.admin_paid_at(), "2027-02-01T12:59");
		await pass();
		expect(marked()).toEqual([]);
	});

	it("is sent once, however often it's clicked", async () => {
		await openDialog();
		POST.mockImplementation(() => new Promise(() => {}));
		const send = within(screen.getByRole("dialog")).getByRole("button", {
			name: submitName,
		});
		act(() => {
			fireEvent.click(send);
			fireEvent.click(send);
		});
		await pass();
		await submit();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it.each([
		"paid",
		"cancelled",
		"refunded",
	] as const)("isn't offered for an order that is %s", async (status) => {
		await show({ ...OPEN_ORDER, status });
		expect(
			screen.queryByRole("button", { name: m.admin_record_payment() }),
		).toBeNull();
	});

	it("says until when it's reserved, and what an open payment at Mollie means", async () => {
		await openDialog({
			...OPEN_ORDER,
			status: "expired",
			payments: [
				{
					id: "99999999-9999-4999-8999-333333333333",
					method: "mollie",
					status: "open",
					amountCents: 12_500,
					paidAt: null,
					dueDate: null,
					refunds: [],
				},
			],
		});
		expect(
			screen.getByText(
				m.admin_record_payment_hold({ date: "01.02.2027, 13:20" }),
			),
		).toBeTruthy();
		expect(screen.getByText(m.admin_record_payment_open())).toBeTruthy();
	});

	it("warns of money that came in without paying the order", async () => {
		await openDialog({
			...OPEN_ORDER,
			status: "expired",
			payments: [
				{
					id: "99999999-9999-4999-8999-444444444444",
					method: "mollie",
					status: "paid",
					amountCents: 12_500,
					paidAt: "2027-02-01T12:05:00.000Z",
					dueDate: null,
					refunds: [],
				},
			],
		});
		expect(alertText()?.replaceAll("\u00a0", " ")).toBe(
			m.admin_record_payment_stray({ amount: "125,00 €" }),
		);
		// The page behind the dialog says it too
		await click(m.admin_cancel());
		expect(rowsOf(m.admin_payments())[0]?.[1]).toBe(
			"eingegangenhat die Bestellung nicht bezahlt",
		);
	});

	it.each([
		["CONFLICT", 409, () => m.admin_record_payment_conflict()],
		["PAYMENT_UNDER_WAY", 409, () => m.admin_record_payment_under_way()],
		["INVITATION_TAKEN", 409, () => m.admin_record_payment_invitation()],
		["BAD_GATEWAY", 502, () => m.admin_record_payment_no_answer()],
		["NOT_FOUND", 404, () => m.error_not_found()],
	])("says why after %s, and stays open", async (code, status, text) => {
		await openDialog();
		POST.mockResolvedValue(refused(status, code));
		await submit();
		expect(alertText()).toBe(text());
		expect(button(m.admin_cancel())).toHaveProperty("disabled", false);
	});

	it("names what's sold out", async () => {
		await openDialog({ ...OPEN_ORDER, status: "expired" });
		POST.mockResolvedValue(
			refused(409, "SOLD_OUT", ["lines[0].holders[0].shiftId", "lines[1]"]),
		);
		await submit();
		expect(alertText()).toBe(
			`${m.admin_record_payment_sold_out()}Hanno Halter: kein Platz mehr in Ausschank, Do., 12.08., 18:00–22:00Tagesticket: nicht mehr genug da`,
		);
	});

	it("names a product once that's sold out in two lines", async () => {
		const [line] = OPEN_ORDER.lines;
		if (!line) throw new Error("no line");
		await openDialog({
			...OPEN_ORDER,
			lines: [line, { ...line, unitPriceCents: 10_050 }],
		});
		POST.mockResolvedValue(refused(409, "SOLD_OUT", ["lines[0]", "lines[1]"]));
		await submit();
		expect(alertText()).toBe(
			`${m.admin_record_payment_sold_out()}Festivalticket: nicht mehr genug da`,
		);
	});

	it("names every holder without a place, also two of the same name", async () => {
		const [line] = OPEN_ORDER.lines;
		const [holder] = line?.holders ?? [];
		if (!line || !holder) throw new Error("no holder");
		await openDialog({
			...OPEN_ORDER,
			lines: [{ ...line, holders: [holder, holder] }],
		});
		POST.mockResolvedValue(
			refused(409, "SOLD_OUT", [
				"lines[0].holders[0].shiftId",
				"lines[0].holders[1].shiftId",
			]),
		);
		await submit();
		expect(
			within(screen.getByRole("alert")).getAllByRole("listitem"),
		).toHaveLength(2);
	});

	it("shows that it was recorded although the answer got lost", async () => {
		await openDialog();
		POST.mockImplementation(() => {
			records();
			return lost();
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_record_payment_closed({ status: "bezahlt" }),
		);
		expect(rowsOf(m.admin_history())[1]?.[2]).toBe("Ada Admin");
	});

	it("can be tried again when the lost one wasn't recorded", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		expect(alertText()).toBe(m.admin_record_payment_no_answer());
		POST.mockImplementation(async () => records());
		await submit();
		expect(POST).toHaveBeenCalledTimes(2);
		expect(fact(m.admin_col_status())).toBe("bezahlt");
	});

	it("shows that the lost one was recorded when the next one is refused", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		POST.mockImplementation(async () => {
			records();
			return refused(409, "CONFLICT");
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_record_payment_closed({ status: "bezahlt" }),
		);
	});

	it("closes when the order turns out to be paid before anything was sent", async () => {
		const { queryClient } = await openDialog();
		says.orders = [PAID_ORDER];
		await act(() =>
			queryClient.invalidateQueries({
				queryKey: orderKeys.detail(OPEN_ORDER.id),
			}),
		);
		await pass();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_record_payment_closed({ status: "bezahlt" }),
		);
		expect(POST).not.toHaveBeenCalled();
	});

	it("shows what the order has become when somebody else was faster", async () => {
		await openDialog();
		POST.mockImplementation(async () => {
			says.orders = [{ ...OPEN_ORDER, status: "cancelled" }];
			return refused(409, "CONFLICT");
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_record_payment_closed({ status: "storniert" }),
		);
	});

	it("says when the order couldn't be loaded again", async () => {
		await openDialog();
		POST.mockImplementation(() => {
			says.orders = null;
			return lost();
		});
		await submit();
		expect(screen.getByText(m.admin_stale())).toBeTruthy();
	});

	it("keeps saying so while it asks again", async () => {
		const { queryClient } = await show(OPEN_ORDER);
		const reload = async () => {
			void queryClient.invalidateQueries({ queryKey: orderKeys.all });
			await pass();
		};
		says.orders = null;
		await reload();
		GET.mockImplementation(() => new Promise(() => {}));
		await reload();
		expect(queryClient.isFetching()).toBe(1);
		expect(screen.getByText(m.admin_stale())).toBeTruthy();
	});

	it("says so offline", async () => {
		const { queryClient } = await show(OPEN_ORDER);
		expect(screen.queryByText(m.admin_stale())).toBeNull();
		onlineManager.setOnline(false);
		void queryClient.invalidateQueries({ queryKey: orderKeys.all });
		await pass();
		expect(screen.getByText(m.admin_stale())).toBeTruthy();
		onlineManager.setOnline(true);
	});

	it("says so from the first failed try on, not only after the last", async () => {
		const { queryClient } = getContext();
		queryClient.setQueryDefaults(orderKeys.all, { retry: 3 });
		await open(<OrderDetailPage />, queryClient);
		says.orders = null;
		await act(async () => {
			void queryClient.invalidateQueries({
				queryKey: orderKeys.detail(OPEN_ORDER.id),
			});
		});
		await pass();
		expect(queryClient.isFetching()).toBe(1);
		expect(screen.getByText(m.admin_stale())).toBeTruthy();
	});

	const isStale = (client: QueryClient, queryKey: readonly unknown[]) =>
		client.getQueryState(queryKey)?.isInvalidated;

	it.each([
		["recorded", async () => records()],
		["refused", async () => refused(409, "SOLD_OUT", ["lines[0]"])],
	])("lets everything it moves load again once it's %s", async (_how, answer) => {
		const { queryClient } = await openDialog();
		const moved = [
			LIST_KEY,
			editionKeys.products(EDITION.id),
			editionKeys.sales(EDITION.id),
			editionKeys.shifts(EDITION.id),
			[...userKeys.all, "list"],
			shopKeys.products,
			editionKeys.invitations(EDITION.id),
		];
		for (const key of moved) queryClient.setQueryData(key, []);
		POST.mockImplementation(answer);
		await submit();
		expect(moved.map((key) => isStale(queryClient, key))).toEqual(
			moved.map(() => true),
		);
	});

	it("leaves nothing behind when its answer comes after signing out", async () => {
		const { queryClient, unmount } = await openDialog();
		let answer = (_result: unknown) => {};
		POST.mockImplementation(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		await submit();
		unmount();
		forgetAccount(queryClient);
		answer(ok(PAID_ORDER));
		await pass();
		expect(queryClient.getQueryData(orderKeys.detail(OPEN_ORDER.id))).toBe(
			undefined,
		);
		expect(queryClient.getMutationCache().getAll()).toEqual([]);
	});
});

describe("an order that waits for a transfer", () => {
	const CANCELLED: Order = {
		...TRANSFER_ORDER,
		status: "cancelled",
		transferDueDate: null,
		payments: TRANSFER_ORDER.payments.map((payment) => ({
			...payment,
			status: "cancelled",
		})),
	};
	const submit = async () => {
		fireEvent.click(
			within(screen.getByRole("dialog")).getByRole("button", {
				name: m.admin_cancel_transfer(),
			}),
		);
		await pass();
	};
	async function openDialog(order: Order = TRANSFER_ORDER) {
		const view = await show(order);
		await click(m.admin_cancel_transfer());
		return view;
	}
	/** The API cancels it, and says so from now on. */
	const cancels = (saved: Order = CANCELLED) => {
		says.orders = [saved];
		return ok(structuredClone(saved), 201);
	};
	const alertText = () => screen.getByRole("alert").textContent;
	const canCancel = () =>
		screen.queryByRole("button", { name: m.admin_cancel_transfer() }) !== null;

	it("says until when, also with its payment", async () => {
		await show(TRANSFER_ORDER);
		expect(fact(m.admin_col_status())).toBe(
			"wartet auf ZahlungÜberweisung bis 15. Februar 2027",
		);
		expect(rowsOf(m.admin_payments())).toEqual([
			[
				"125,00 €Überweisung über Mollie",
				"noch nicht bezahltÜberweisung bis 15. Februar 2027",
				"—",
				"—",
			],
		]);
	});

	it("says what recording a payment by hand means for it", async () => {
		await show(TRANSFER_ORDER);
		await click(m.admin_record_payment());
		expect(screen.getByText(m.admin_record_payment_transfer())).toBeTruthy();
		expect(screen.queryByText(m.admin_record_payment_open())).toBeNull();
	});

	it.each([
		["waits for an online payment", OPEN_ORDER],
		["is paid", PAID_ORDER],
		["is cancelled already", CANCELLED],
		["has expired", { ...CANCELLED, status: "expired" }],
	] as const)("can't be cancelled when it %s", async (_, order) => {
		await show(order);
		expect(canCancel()).toBe(false);
	});

	it("can be cancelled, after a dialog that names it and who gets a mail", async () => {
		await openDialog();
		const dialog = screen.getByRole("dialog").textContent;
		expect(dialog).toContain("GS27-7KQ4M9");
		expect(dialog).toContain(
			m.admin_cancel_transfer_mail({ email: "bea@example.com" }),
		);
		expect(POST).not.toHaveBeenCalled();

		POST.mockImplementation(async () => cancels());
		await submit();
		expect(POST.mock.calls).toEqual([
			[
				"/order/{id}/cancellation",
				{
					params: { path: { id: TRANSFER_ORDER.id } },
					signal: expect.any(AbortSignal),
				},
			],
		]);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.getByRole("status").textContent).toBe(
			m.admin_cancel_transfer_done(),
		);
		expect(fact(m.admin_col_status())).toBe("storniert");
		expect(canCancel()).toBe(false);
	});

	it("stays when the dialog is closed", async () => {
		await openDialog();
		await click(m.order_cancel_keep());
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(canCancel()).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("says that nobody gets a mail when the buyer's account is deleted", async () => {
		await openDialog({
			...TRANSFER_ORDER,
			buyer: { ...TRANSFER_ORDER.buyer, email: null },
		});
		expect(screen.getByText(m.admin_cancel_transfer_no_mail())).toBeTruthy();
	});

	it("is cancelled once, however often it's clicked", async () => {
		await openDialog();
		POST.mockImplementation(() => new Promise(() => {}));
		const cancel = within(screen.getByRole("dialog")).getByRole("button", {
			name: m.admin_cancel_transfer(),
		});
		act(() => {
			cancel.click();
			cancel.click();
		});
		await pass();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it.each([
		["CONFLICT", 409, () => m.admin_cancel_transfer_conflict()],
		["PAYMENT_UNDER_WAY", 409, () => m.admin_cancel_transfer_under_way()],
		["BAD_GATEWAY", 502, () => m.admin_cancel_transfer_no_answer()],
		["NOT_FOUND", 404, () => m.error_not_found()],
	])("says why after %s, and can be tried again", async (code, status, text) => {
		await openDialog();
		POST.mockResolvedValueOnce(refused(status, code));
		await submit();
		expect(alertText()).toBe(text());

		POST.mockImplementation(async () => cancels());
		await submit();
		expect(fact(m.admin_col_status())).toBe("storniert");
	});

	it("shows what it has become when the money was faster", async () => {
		await openDialog();
		POST.mockImplementation(async () => {
			says.orders = [PAID_ORDER];
			return refused(409, "CONFLICT");
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_cancel_transfer_closed({ status: "bezahlt" }),
		);
	});

	it("shows that it was cancelled although the answer got lost", async () => {
		await openDialog();
		POST.mockImplementation(() => {
			cancels();
			return lost();
		});
		await submit();
		expect(alertText()).toBe(
			m.admin_cancel_transfer_closed({ status: "storniert" }),
		);
	});

	it("lets the list, the capacity and the shop load again once it's cancelled", async () => {
		const { queryClient } = await openDialog();
		const moved = [
			LIST_KEY,
			editionKeys.products(EDITION.id),
			editionKeys.sales(EDITION.id),
			editionKeys.shifts(EDITION.id),
			shopKeys.products,
		];
		for (const key of moved) queryClient.setQueryData(key, []);
		POST.mockImplementation(async () => cancels());
		await submit();
		expect(
			moved.map((key) => queryClient.getQueryState(key)?.isInvalidated),
		).toEqual(moved.map(() => true));
	});
});

describe("an invitation's order", () => {
	const invitationId = "bbbbbbbb-bbbb-4bbb-8bbb-111111111111";
	const link = () =>
		screen
			.getByRole("link", { name: m.admin_order_invitation_link() })
			.getAttribute("href");

	it.each([
		["waits for a transfer", TRANSFER_ORDER],
		["waits for another payment", OPEN_ORDER],
		["is only reserved", { ...OPEN_ORDER, status: "reserved" }],
	] as const)("can't be cancelled here while it %s, but by its invitation", async (_what, order) => {
		says.orders = [{ ...order, invitationId }];
		await open(<OrderDetailPage />);
		await pass();
		expect(
			screen.queryByRole("button", { name: m.admin_cancel_transfer() }),
		).toBeNull();
		expect(screen.getByText(m.admin_order_invitation_cancel())).toBeTruthy();
		expect(link()).toBe(
			`/admin/einladungen?{"year":2027,"invitation":"${invitationId}"}#${invitationId}`,
		);
	});

	it("leads to its invitation once it's paid, without a word about cancelling", async () => {
		says.orders = [{ ...PAID_ORDER, invitationId }];
		await open(<OrderDetailPage />);
		expect(screen.queryByText(m.admin_order_invitation_cancel())).toBeNull();
		expect(link()).toContain(invitationId);
	});

	it("is the only one that leads to an invitation", async () => {
		says.orders = [TRANSFER_ORDER];
		await open(<OrderDetailPage />);
		expect(
			screen.queryByRole("link", { name: m.admin_order_invitation_link() }),
		).toBeNull();
		expect(button(m.admin_cancel_transfer())).toBeTruthy();
	});

	it("says why its late money went back", async () => {
		says.orders = [
			{
				...TRANSFER_ORDER,
				invitationId,
				status: "cancelled",
				transferDueDate: null,
				payments: TRANSFER_ORDER.payments.map((payment) => ({
					...payment,
					status: "paid",
					paidAt: "2027-02-01T12:00:00.000Z",
					refunds: [
						{
							id: "cccccccc-cccc-4ccc-8ccc-111111111111",
							kind: "automatic",
							reason: "invitation_taken",
							status: "pending",
							amountCents: payment.amountCents,
							movedAt: null,
							cameBackAt: null,
							createdAt: "2027-02-01T12:00:00.000Z",
						},
					],
				})),
			},
		];
		await open(<OrderDetailPage />);
		expect(
			screen.getByText(m.admin_refund_reason_invitation_taken()),
		).toBeTruthy();
	});
});

describe("the order's mails", () => {
	const mail = (changes: Partial<OrderMail>): Order => ({
		...PAID_ORDER,
		mails: [{ ...CONFIRMATION, ...changes }],
	});

	it("say what each was, whom it went to, how far it got and why", async () => {
		await show(PAID_ORDER);
		expect(rowsOf(m.admin_tab_mails())).toEqual([
			[
				"Bestätigung mit allen Ticketsbea@example.com",
				"zugestellt",
				"01.02.2027, 13:01",
			],
			[
				"Tickets für eine andere Personhanno@example.com",
				"nicht angekommen: vom Mailserver abgewiesenMeldung: 550 5.1.1 <hanno@example.com>: user unknown",
				"01.02.2027, 13:02",
			],
		]);
	});

	it.each([
		["pending", "wird noch gesendet", "still being sent"],
		[
			"sent",
			"gesendet, Ankunft nicht bestätigt",
			"sent, arrival not confirmed",
		],
		["delivered", "zugestellt", "delivered"],
		[
			"failed",
			"nicht angekommen: ließ sich nicht senden",
			"didn't arrive: it couldn't be sent",
		],
		[
			"bounced",
			"nicht angekommen: vom Mailserver abgewiesen",
			"didn't arrive: refused by the mail server",
		],
	] as const)("tell %s apart", async (progress, de, en) => {
		await show(mail({ progress }));
		expect(rowsOf("Mails")[0]?.[1]).toBe(de);
		cleanup();
		overwriteGetLocale(() => "en");
		await show(mail({ progress }));
		expect(rowsOf("Emails")[0]?.[1]).toBe(en);
	});

	it("say why one that's still being sent hasn't gone out yet", async () => {
		await show(mail({ progress: "pending", reason: "connect ETIMEDOUT" }));
		expect(rowsOf("Mails")[0]?.[1]).toBe(
			"wird noch gesendetMeldung: connect ETIMEDOUT",
		);
	});

	it("can be gone, or never have been", async () => {
		await show({ ...PAID_ORDER, mails: [] });
		expect(screen.getByText(m.admin_order_mails_empty())).toBeTruthy();
		expect(button(m.admin_resend())).toBeTruthy();
	});

	it("can be of a kind this page doesn't know", async () => {
		await show(mail({ template: "ticket-links" }));
		expect(rowsOf("Mails")[0]?.[0]).toBe(
			"Andere Mail (ticket-links)bea@example.com",
		);
	});
});

describe("the history", () => {
	it("marks a move to another account, which isn't a second payment", async () => {
		const [ordered, paid] = PAID_ORDER.history;
		if (!ordered || !paid) throw new Error("no history");
		await show({
			...PAID_ORDER,
			history: [
				ordered,
				paid,
				{
					...paid,
					buyerChanged: true,
					changedAt: "2027-02-02T09:00:00.000Z",
				},
			],
		});
		expect(rowsOf(m.admin_history()).slice(1)).toEqual([
			["01.02.2027, 13:00", "bezahlt", "Ada Admin"],
			[
				"02.02.2027, 10:00",
				"An das Konto einer anderen Adresse übertragenStatus weiter: bezahlt",
				"Ada Admin",
			],
		]);
	});
});

describe("sending the tickets again", () => {
	const CORRECTED = "bea@example.org";
	/** The order with the mails of one more send, to `email`. */
	const resent = (email = "bea@example.com", order = PAID_ORDER): Order => ({
		...order,
		buyer: { ...order.buyer, email },
		mails: [
			...order.mails,
			{
				...CONFIRMATION,
				id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(order.mails.length).padStart(12, "0")}`,
				recipient: email,
				progress: "pending",
				progressedAt: "2027-02-01T12:30:00.000Z",
			},
		],
	});
	/** The API sends them, and says so from now on. */
	const sends = (saved = resent()) => {
		says.orders = [saved];
		return ok(structuredClone(saved));
	};
	async function openDialog(order: Order = PAID_ORDER) {
		const view = await show(order);
		await click(m.admin_resend());
		return view;
	}
	const dialog = () => screen.getByRole("dialog");
	const sendButton = () =>
		within(dialog()).getByRole("button", { name: /senden$/ });
	const submit = async () => {
		fireEvent.click(sendButton());
		await pass();
	};
	const reload = (queryClient: QueryClient) =>
		act(async () => {
			await queryClient.invalidateQueries({
				queryKey: orderKeys.detail(OPEN_ORDER.id),
			});
		});
	const alertText = () => screen.getByRole("alert").textContent;

	it("names what stops working before it's sent, less for the same address", async () => {
		await openDialog();
		expect(dialog().textContent).toContain(m.admin_resend_intro());
		expect(m.admin_resend_intro()).toContain(
			"kein Link aus den bisherigen Mails mehr, auch nicht bei diesen Personen",
		);
		// Whoever comes from a holder's bounced mail would look for that
		expect(m.admin_resend_intro()).toContain(
			"Deren Adressen lassen sich hier nicht ändern",
		);
		expect(dialog().textContent).toContain(
			"Es geht an bea@example.com. Die bisherigen QR-Codes gelten weiter",
		);
		expect(screen.queryByRole("alert")).toBeNull();

		type(m.admin_resend_email(), CORRECTED);
		expect(alertText()).toBe(m.admin_resend_other());
		expect(alertText()).toContain(
			"Alle bisherigen QR-Codes werden ungültig, auch die der anderen Personen",
		);
		expect(alertText()).toContain("gehören danach zum Konto dieser Adresse");
		expect(dialog().textContent).not.toContain("gelten weiter");
		expect(sendButton().textContent).toBe(m.admin_resend_submit_other());
		expect(POST).not.toHaveBeenCalled();
	});

	it("goes to the same address, and shows the new mail as not sent yet", async () => {
		await openDialog();
		POST.mockImplementation(async () => sends());
		await submit();
		expect(POST.mock.calls).toEqual([
			[
				"/order/{id}/confirmation",
				{
					params: { path: { id: OPEN_ORDER.id } },
					body: { email: undefined },
					signal: expect.any(AbortSignal),
				},
			],
		]);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.getByRole("status").textContent).toBe(m.admin_resend_done());
		expect(rowsOf("Mails").at(-1)?.slice(0, 2)).toEqual([
			"Bestätigung mit allen Ticketsbea@example.com",
			"wird noch gesendet",
		]);
	});

	it("goes to a corrected address, whose order it is then", async () => {
		await openDialog();
		POST.mockImplementation(async () => sends(resent(CORRECTED)));
		type(m.admin_resend_email(), ` ${CORRECTED} `);
		await submit();
		expect(POST.mock.calls[0]?.[1].body).toEqual({ email: CORRECTED });
		expect(fact(m.admin_order_buyer())).toBe(`Bea Beispiel${CORRECTED}`);
	});

	it("takes the buyer's own address for the same one, however it's typed", async () => {
		await openDialog();
		POST.mockImplementation(async () => sends());
		type(m.admin_resend_email(), "Bea@Example.com");
		expect(dialog().textContent).toContain("gelten weiter");
		await submit();
		expect(POST.mock.calls[0]?.[1].body).toEqual({ email: undefined });
	});

	it("needs an address once the buyer's account is deleted", async () => {
		await openDialog({
			...PAID_ORDER,
			buyer: { ...PAID_ORDER.buyer, email: null },
		});
		expect(screen.getByText(m.admin_resend_email_needed())).toBeTruthy();
		expect(dialog().textContent).not.toContain("gelten weiter");
		await submit();
		expect(POST).not.toHaveBeenCalled();
		POST.mockImplementation(async () => sends(resent(CORRECTED)));
		type(m.admin_resend_email(), CORRECTED);
		await submit();
		expect(POST.mock.calls[0]?.[1].body).toEqual({ email: CORRECTED });
	});

	it("keeps no corrected address for the next time", async () => {
		await openDialog();
		type(m.admin_resend_email(), CORRECTED);
		await click(m.admin_cancel());
		await click(m.admin_resend());
		expect(field(m.admin_resend_email()).value).toBe("");
		expect(dialog().textContent).toContain("gelten weiter");
	});

	it("keeps the address out of the page's, and from the browser", async () => {
		const address = window.location.href;
		await openDialog();
		const input = field(m.admin_resend_email());
		expect(input.autocomplete).toBe("off");
		// Without a name, not even the browser's own submit could put it there
		expect(input.name).toBe("");
		POST.mockImplementation(async () => sends(resent(CORRECTED)));
		type(m.admin_resend_email(), CORRECTED);
		await submit();
		expect(window.location.href).toBe(address);
	});

	it.each([
		"reserved",
		"awaiting_payment",
		"expired",
		"cancelled",
		"refunded",
	] as const)("isn't offered for an order that is %s", async (status) => {
		await show({ ...PAID_ORDER, status });
		expect(screen.queryByRole("button", { name: m.admin_resend() })).toBeNull();
		expect(rowsOf("Mails")).toHaveLength(2);
	});

	it("is sent once, however often it's clicked", async () => {
		await openDialog();
		POST.mockImplementation(() => new Promise(() => {}));
		const send = sendButton();
		act(() => {
			fireEvent.click(send);
			fireEvent.click(send);
		});
		await pass();
		await submit();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("keeps the address as it was sent until there's an answer", async () => {
		await openDialog();
		type(m.admin_resend_email(), CORRECTED);
		let answer: (result: unknown) => void = () => {};
		POST.mockImplementation(
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		await submit();
		expect(field(m.admin_resend_email()).disabled).toBe(true);
		expect(alertText()).toBe(m.admin_resend_other());
		answer(refused(409, "CONFLICT"));
		await pass();
		expect(field(m.admin_resend_email()).disabled).toBe(false);
	});

	it("can be done again afterwards", async () => {
		await openDialog();
		POST.mockImplementation(async () => sends());
		await submit();
		await click(m.admin_resend());
		expect(dialog()).toBeTruthy();
		POST.mockImplementation(async () =>
			sends(resent("bea@example.com", resent())),
		);
		await submit();
		expect(POST).toHaveBeenCalledTimes(2);
		expect(screen.getByRole("status").textContent).toBe(m.admin_resend_done());
	});

	it("forgets a refusal with its dialog, since nothing was sent", async () => {
		await openDialog();
		POST.mockResolvedValue(refused(409, "MAIL_UNDER_WAY"));
		await submit();
		await click(m.admin_cancel());
		expect(screen.queryByRole("alert")).toBeNull();
		await click(m.admin_resend());
		expect(within(dialog()).queryByRole("alert")).toBeNull();
	});

	it("isn't sent to an address the buyer has changed meanwhile", async () => {
		await openDialog();
		const moved = {
			...PAID_ORDER,
			buyer: { ...PAID_ORDER.buyer, email: "bea@example.net" },
		};
		says.orders = [moved];
		await submit();
		expect(POST).not.toHaveBeenCalled();
		expect(alertText()).toBe(m.admin_resend_buyer_changed());
		expect(dialog().textContent).toContain("Es geht an bea@example.net.");
		// Now the dialog has said so
		POST.mockImplementation(async () =>
			sends(resent("bea@example.net", moved)),
		);
		await submit();
		expect(POST.mock.calls[0]?.[1].body).toEqual({ email: undefined });
	});

	it("isn't sent later by itself when the browser is offline", async () => {
		await openDialog();
		onlineManager.setOnline(false);
		GET.mockImplementation(lost);
		await submit();
		expect(alertText()).toBe(m.admin_resend_order_unknown());
		GET.mockImplementation(answerGet);
		await act(async () => onlineManager.setOnline(true));
		await pass();
		expect(POST).not.toHaveBeenCalled();
	});

	it.each([
		["MAIL_UNDER_WAY", 409, () => m.error_mail_under_way()],
		["CONFLICT", 409, () => m.admin_resend_conflict()],
		["NOT_FOUND", 404, () => m.admin_order_missing()],
		["INTERNAL", 500, () => m.admin_resend_no_answer()],
	])("says why after %s, and keeps the address", async (code, status, text) => {
		await openDialog();
		type(m.admin_resend_email(), CORRECTED);
		POST.mockResolvedValue(refused(status, code));
		await submit();
		expect(
			within(dialog())
				.getAllByRole("alert")
				.map(({ textContent }) => textContent),
		).toEqual([m.admin_resend_other(), text()]);
		expect(field(m.admin_resend_email()).value).toBe(CORRECTED);
		expect(button(m.admin_cancel())).toHaveProperty("disabled", false);
	});

	it("marks an address the API refuses, until it's changed", async () => {
		await openDialog();
		type(m.admin_resend_email(), "bea@example");
		POST.mockResolvedValue(refused(400, "VALIDATION_FAILED", ["email"]));
		await submit();
		expect(marked()).toEqual([m.admin_resend_email()]);
		type(m.admin_resend_email(), CORRECTED);
		await pass();
		expect(marked()).toEqual([]);
	});

	it("shows that the order isn't paid any more", async () => {
		await openDialog();
		POST.mockImplementation(async () => {
			says.orders = [{ ...PAID_ORDER, status: "refunded" }];
			return refused(409, "CONFLICT");
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(
			m.admin_resend_closed({ status: "Geld zurückgegangen" }),
		);
		expect(screen.queryByRole("button", { name: m.admin_resend() })).toBeNull();
	});

	it("asks for an address when the buyer deleted their account meanwhile", async () => {
		await openDialog();
		POST.mockImplementation(async () => {
			says.orders = [
				{ ...PAID_ORDER, buyer: { ...PAID_ORDER.buyer, email: null } },
			];
			return refused(409, "CONFLICT");
		});
		await submit();
		expect(alertText()).toBe(m.admin_resend_conflict());
		expect(screen.getByText(m.admin_resend_email_needed())).toBeTruthy();
	});

	it("shows that it was sent although the answer got lost, and sends nothing more", async () => {
		await openDialog();
		POST.mockImplementation(() => {
			sends();
			return lost();
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(m.admin_resend_new_mails());
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("doesn't send again when the lost one turns out to have been sent", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		expect(alertText()).toBe(m.admin_resend_no_answer());
		// Only now does it show up
		sends();
		await submit();
		expect(POST).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(m.admin_resend_new_mails());
	});

	it("can be sent again when the lost one wasn't", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		POST.mockImplementation(async () => sends());
		await submit();
		expect(POST).toHaveBeenCalledTimes(2);
		expect(screen.getByRole("status").textContent).toBe(m.admin_resend_done());
	});

	it("still says that nobody knows once its dialog is closed, and then that it was sent", async () => {
		const { queryClient } = await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		await click(m.admin_cancel());
		expect(alertText()).toBe(m.admin_resend_no_answer());
		sends();
		await reload(queryClient);
		await pass();
		expect(alertText()).toBe(m.admin_resend_new_mails());
	});

	it("still says that nobody knows after another try that wasn't sent", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		says.orders = null;
		await submit();
		expect(alertText()).toBe(m.admin_resend_order_unknown());
		await click(m.admin_cancel());
		expect(screen.getByText(m.admin_resend_no_answer())).toBeTruthy();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("shows the lost one's mails when they're what the next try is refused for", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		// The API was still at it, and is done by the time it looks at the second one
		POST.mockImplementationOnce(async () => {
			sends();
			return refused(409, "MAIL_UNDER_WAY");
		});
		await submit();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(alertText()).toBe(m.admin_resend_new_mails());
	});

	it.each([
		["left and opened again", true],
		["loaded anew", false],
	])("knows of a lost one when the page is %s", async (_how, keepsClient) => {
		const { queryClient } = await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		const again = async () => {
			cleanup();
			// What's loaded counts as new for a second
			await pass(1000);
			await open(
				<OrderDetailPage />,
				...(keepsClient ? ([queryClient] as const) : []),
			);
			await pass();
		};
		await again();
		expect(alertText()).toBe(m.admin_resend_no_answer());
		sends();
		await again();
		expect(alertText()).toBe(m.admin_resend_new_mails());

		// Whoever has read that can send again, and then it's settled
		POST.mockImplementation(async () =>
			sends(resent("bea@example.com", resent())),
		);
		await click(m.admin_resend());
		await submit();
		expect(POST).toHaveBeenCalledTimes(2);
		await again();
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it.each<{
		how: string;
		answer: () => unknown;
		text: () => string | undefined;
	}>([
		{
			how: "sent",
			answer: () => sends(),
			text: () => m.admin_resend_new_mails(),
		},
		{
			how: "lost",
			answer: lost,
			text: () => m.admin_resend_no_answer(),
		},
		{
			how: "refused",
			answer: () => refused(409, "MAIL_UNDER_WAY"),
			text: () => undefined,
		},
	])("can't be sent twice by leaving the page, and it says so once it's $how", async ({
		answer,
		text,
	}) => {
		const { queryClient, unmount } = await openDialog();
		POST.mockImplementation(async () => {
			await new Promise((resolve) => setTimeout(resolve, 50));
			return answer();
		});
		await submit();
		unmount();
		await open(<OrderDetailPage />, queryClient);
		expect(button(m.admin_resend())).toHaveProperty("disabled", true);
		expect(screen.queryByRole("alert")).toBeNull();
		await pass(100);
		expect(button(m.admin_resend())).toHaveProperty("disabled", false);
		expect(screen.queryByRole("alert")?.textContent).toBe(text());
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("says nothing of a lost one any more once the order isn't paid", async () => {
		await openDialog();
		POST.mockImplementationOnce(lost);
		await submit();
		cleanup();
		await show({ ...PAID_ORDER, status: "refunded" });
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("keeps no address in the browser", async () => {
		await openDialog();
		type(m.admin_resend_email(), CORRECTED);
		POST.mockImplementationOnce(lost);
		await submit();
		expect(sessionStorage).toHaveLength(1);
		expect(JSON.stringify(sessionStorage)).not.toContain("@");
	});

	it("isn't sent when another admin was faster, even if the order can't be loaded again", async () => {
		await openDialog();
		sends(resent(CORRECTED));
		GET.mockImplementation((path: string, init) => {
			const answer = answerGet(path, init);
			if (path === "/order/{id}") says.orders = null;
			return answer;
		});
		await submit();
		expect(POST).not.toHaveBeenCalled();
		expect(fact(m.admin_order_buyer())).toBe(`Bea Beispiel${CORRECTED}`);
		expect(screen.getByText(m.admin_resend_new_mails())).toBeTruthy();
	});

	it("isn't sent when another admin was faster", async () => {
		await openDialog();
		sends(resent(CORRECTED));
		await submit();
		expect(POST).not.toHaveBeenCalled();
		expect(alertText()).toBe(m.admin_resend_new_mails());
		expect(fact(m.admin_order_buyer())).toBe(`Bea Beispiel${CORRECTED}`);
		// Whoever has seen that can still do it
		POST.mockImplementation(async () =>
			sends(resent(CORRECTED, resent(CORRECTED))),
		);
		await click(m.admin_resend());
		await submit();
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("isn't sent when nobody knows how the order stands", async () => {
		await openDialog();
		says.orders = null;
		await submit();
		expect(POST).not.toHaveBeenCalled();
		expect(within(dialog()).getByRole("alert").textContent).toBe(
			m.admin_resend_order_unknown(),
		);
	});

	it.each([
		["sent", async () => sends(resent(CORRECTED))],
		["refused", async () => refused(409, "CONFLICT")],
		["lost", lost],
	])("lets the lists of orders and accounts load again once it's %s", async (_how, answer) => {
		const { queryClient } = await openDialog();
		const moved = [LIST_KEY, [...userKeys.all, "list"]];
		for (const key of moved) queryClient.setQueryData(key, []);
		POST.mockImplementation(answer);
		await submit();
		expect(
			moved.map((key) => queryClient.getQueryState(key)?.isInvalidated),
		).toEqual([true, true]);
	});

	it("leaves nothing behind when its answers come after signing out", async () => {
		const { queryClient, unmount } = await openDialog();
		const answers: ((result: unknown) => void)[] = [];
		const waits = () =>
			new Promise((resolve) => {
				answers.push(resolve);
			});
		GET.mockImplementation(waits);
		POST.mockImplementation(waits);
		await submit();
		unmount();
		forgetAccount(queryClient);
		for (const answer of [PAID_ORDER, resent()]) {
			answers.shift()?.(ok(answer));
			await pass();
		}
		expect(POST).toHaveBeenCalledTimes(1);
		expect(queryClient.getQueryData(orderKeys.detail(OPEN_ORDER.id))).toBe(
			undefined,
		);
		expect(queryClient.getMutationCache().getAll()).toEqual([]);
	});
});
