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
	type OrderPayment,
	orderKeys,
	type PaymentRefund,
} from "../api/orders";
import { userKeys } from "../api/users";
import {
	answerGet,
	button,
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
	GET.mockReset().mockImplementation(answerGet);
	POST.mockReset();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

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
			[...editionKeys.orders(EDITION.id), { search: "", offset: 0 }],
			editionKeys.products(EDITION.id),
			editionKeys.shifts(EDITION.id),
			[...userKeys.all, "list"],
			shopKeys.products,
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
