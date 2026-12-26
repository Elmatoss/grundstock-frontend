import { onlineManager } from "@tanstack/react-query";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountKeys } from "#/features/account/api/account";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { writeDraft } from "../lib/shiftDraft";
import {
	answerGet,
	button,
	COOKING,
	click,
	EDITION,
	EVENING,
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
	SERVING,
	says,
	type,
} from "../testing";
import { NewShiftsPage } from "./NewShiftsPage";

const { GET, POST } = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST } }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<object>()),
	...(await import("../testing")).fakeRouter,
}));

const deviceZone = process.env.TZ;

interface Sent {
	body: {
		shiftTypeId: string;
		capacity: number;
		times: { startsAt: string; endsAt: string }[];
	};
}

/** Adds what was sent to the list, as the API does. */
function save({ body }: Sent) {
	const added = body.times.map((times, index) => ({
		...EVENING,
		...times,
		id: `new-${index}`,
		shiftTypeId: body.shiftTypeId,
		capacity: body.capacity,
		taken: 0,
	}));
	says.shifts = [...(says.shifts ?? []), ...added];
	return added;
}

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	sessionStorage.clear();
	resetSays();
	says.shifts = [];
	goTo({ year: 2027, type: SERVING.id });
	GET.mockReset().mockImplementation(answerGet);
	POST.mockReset().mockImplementation(async (_path: string, init: Sent) =>
		ok(save(init), 201),
	);
});
afterEach(() => {
	onlineManager.setOnline(true);
	cleanup();
	vi.useRealTimers();
	if (deviceZone === undefined) delete process.env.TZ;
	else process.env.TZ = deviceZone;
});

const cell = (label: string, number: number) =>
	m.admin_row_field({ field: label, number });
const rowCount = () => screen.queryAllByRole("listitem").length;
const create = (count: number) => m.admin_shifts_create({ count });
const alertText = () => screen.getByRole("alert").textContent;

/** 18:00 to 22:00 and 22:00 to 02:00 on both days: four rows. */
async function fillPattern() {
	type(m.admin_pattern_first_day(), "2027-08-12");
	type(m.admin_pattern_last_day(), "2027-08-13");
	type(m.admin_pattern_from(), "18:00");
	type(m.admin_pattern_hours(), "4");
	type(m.admin_pattern_per_day(), "2");
	await click(m.admin_pattern_add({ count: 4 }));
}

async function openFilled() {
	const view = await open(<NewShiftsPage />);
	type(m.admin_capacity(), "3");
	await fillPattern();
	return view;
}

const TIMES = [
	{ startsAt: "2027-08-12T16:00:00.000Z", endsAt: "2027-08-12T20:00:00.000Z" },
	{ startsAt: "2027-08-12T20:00:00.000Z", endsAt: "2027-08-13T00:00:00.000Z" },
	{ startsAt: "2027-08-13T16:00:00.000Z", endsAt: "2027-08-13T20:00:00.000Z" },
	{ startsAt: "2027-08-13T20:00:00.000Z", endsAt: "2027-08-14T00:00:00.000Z" },
];

describe("several shifts at once", () => {
	it.each([
		"Europe/Berlin",
		"America/Los_Angeles",
		"Asia/Tokyo",
	])("are sent in one go, with Berlin's times on a device in %s", async (zone) => {
		process.env.TZ = zone;
		const { queryClient } = await openFilled();
		queryClient.setQueryData(shopKeys.all, "old");
		expect(rowCount()).toBe(4);
		await click(create(4));

		expect(POST).toHaveBeenCalledExactlyOnceWith(
			"/shift",
			expect.objectContaining({
				body: { shiftTypeId: SERVING.id, capacity: 3, times: TIMES },
			}),
		);
		expect(screen.getByRole("status").textContent).toBe(
			m.admin_shifts_created({ count: 4 }),
		);
		expect(rowCount()).toBe(0);
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("have the edition's days filled in", async () => {
		await open(<NewShiftsPage />);
		expect(field(m.admin_pattern_first_day()).value).toBe("2027-08-12");
		expect(field(m.admin_pattern_last_day()).value).toBe("2027-08-15");
	});

	it("can be changed, removed and added row by row", async () => {
		await openFilled();
		type(cell(m.admin_shift_to(), 1), "21:30");
		await click(m.admin_row_remove_item({ number: 4 }));
		await click(m.admin_row_remove_item({ number: 3 }));
		await click(m.admin_row_add());
		// Not complete yet
		expect(button(create(2)).hasAttribute("disabled")).toBe(true);
		type(cell(m.admin_shift_from(), 3), "10:00");
		type(cell(m.admin_shift_to(), 3), "12:00");
		await click(create(3));
		expect(POST.mock.calls[0]?.[1].body.times).toEqual([
			{ ...TIMES[0], endsAt: "2027-08-12T19:30:00.000Z" },
			TIMES[1],
			{
				startsAt: "2027-08-12T08:00:00.000Z",
				endsAt: "2027-08-12T10:00:00.000Z",
			},
		]);
	});

	it("keep their rows when another type is picked", async () => {
		await openFilled();
		type(m.admin_type(), COOKING.id);
		await pass();
		await click(create(4));
		expect(POST.mock.calls[0]?.[1].body.shiftTypeId).toBe(COOKING.id);
	});

	it.each(["0", "1001", "2.5", ""])("take no %j places", async (places) => {
		await openFilled();
		type(m.admin_capacity(), places);
		await click(create(4));
		expect(field(m.admin_capacity()).validity.valid).toBe(false);
		expect(POST).not.toHaveBeenCalled();
	});

	it("need their last day after the first", async () => {
		await open(<NewShiftsPage />);
		type(m.admin_pattern_last_day(), "2027-08-11");
		expect(field(m.admin_pattern_last_day()).validity.rangeUnderflow).toBe(
			true,
		);
	});

	it("mark the date when its year can only be a slip", async () => {
		await openFilled();
		type(cell(m.admin_shift_date(), 1), "0027-08-12");
		expect(marked()).toEqual([cell(m.admin_shift_date(), 1)]);
		expect(screen.getByText(m.admin_date_out_of_range())).toBeTruthy();
	});

	it("are at most 200", async () => {
		await open(<NewShiftsPage />);
		type(m.admin_pattern_last_day(), "2027-08-31");
		type(m.admin_pattern_from(), "00:00");
		type(m.admin_pattern_hours(), "1");
		type(m.admin_pattern_per_day(), "11");
		expect(alertText()).toBe(
			m.admin_pattern_too_many({ count: 220, room: 200 }),
		);
		expect(
			button(m.admin_pattern_add({ count: 220 })).hasAttribute("disabled"),
		).toBe(true);
		type(m.admin_pattern_per_day(), "10");
		await click(m.admin_pattern_add({ count: 200 }));
		expect(rowCount()).toBe(200);
		expect(button(m.admin_row_add()).hasAttribute("disabled")).toBe(true);
	});

	it("wait until a time that the clock change skips is corrected", async () => {
		await openFilled();
		type(cell(m.admin_shift_date(), 1), "2027-03-28");
		type(cell(m.admin_shift_from(), 1), "02:30");
		expect(marked()).toEqual([cell(m.admin_shift_from(), 1)]);
		expect(screen.getByText(m.admin_time_skipped())).toBeTruthy();
		expect(button(create(3)).hasAttribute("disabled")).toBe(true);
	});

	it("speak English", async () => {
		overwriteGetLocale(() => "en");
		await openFilled();
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Add shifts",
		);
		await click("Add shifts (4)");
		expect(screen.getByRole("status").textContent).toBe("Shifts added: 4");
	});
});

describe("nothing is added twice", () => {
	it("on a double click", async () => {
		POST.mockImplementation(
			(_path: string, init: Sent) =>
				new Promise((answer) =>
					setTimeout(() => answer(ok(save(init), 201)), 50),
				),
		);
		await openFilled();
		const submit = button(create(4));
		fireEvent.click(submit);
		fireEvent.click(submit);
		await pass();
		expect(button(create(4)).hasAttribute("disabled")).toBe(true);
		await pass(100);
		expect(POST).toHaveBeenCalledTimes(1);
		expect(screen.getByRole("status")).toBeTruthy();
	});

	it("after an answer that was lost", async () => {
		POST.mockImplementation((_path: string, init: Sent) => {
			save(init);
			return lost();
		});
		await openFilled();
		await click(create(4));
		expect(alertText()).toBe(m.admin_outcome_unknown());
		// The list was asked again, so the rows show that they're there
		expect(screen.getAllByText(m.admin_row_exists())).toHaveLength(4);
		expect(button(create(0)).hasAttribute("disabled")).toBe(true);
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("and what's there already can be cleared away", async () => {
		POST.mockImplementation((_path: string, init: Sent) => {
			save(init);
			return lost();
		});
		await openFilled();
		await click(create(4));
		type(cell(m.admin_shift_to(), 4), "03:00");
		await click(m.admin_rows_remove_needless({ count: 3 }));
		expect(rowCount()).toBe(1);
		expect(field(cell(m.admin_shift_to(), 1)).value).toBe("03:00");
	});

	it("while the browser is offline, or once it's back", async () => {
		const { queryClient } = await openFilled();
		onlineManager.setOnline(false);
		// The page's own request waits for the connection
		void queryClient.invalidateQueries();
		await pass();
		GET.mockImplementation(lost);
		await click(create(4));
		expect(alertText()).toBe(m.admin_refused_list_unknown());
		GET.mockImplementation(answerGet);
		await act(async () => onlineManager.setOnline(true));
		await pass();
		expect(POST).not.toHaveBeenCalled();
		expect(rowCount()).toBe(4);
	});

	it("when the page is left and opened again meanwhile", async () => {
		POST.mockImplementation(
			(_path: string, init: Sent) =>
				new Promise((answer) =>
					setTimeout(() => answer(ok(save(init), 201)), 50),
				),
		);
		const { queryClient, unmount } = await openFilled();
		await click(create(4));
		unmount();
		const again = await open(<NewShiftsPage />, queryClient);
		expect(button(create(4)).hasAttribute("disabled")).toBe(true);
		await pass(100);
		expect(screen.getAllByText(m.admin_row_exists())).toHaveLength(4);
		again.unmount();
		// Made, they aren't kept for the next visit
		await open(<NewShiftsPage />, queryClient);
		expect(rowCount()).toBe(0);
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("when the list couldn't be asked again after that", async () => {
		POST.mockImplementation((_path: string, init: Sent) => {
			save(init);
			says.shifts = null;
			return lost();
		});
		await openFilled();
		await click(create(4));
		await click(create(4));
		expect(alertText()).toBe(m.admin_refused_list_unknown());
		expect(rowCount()).toBe(4);
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("when another admin was faster", async () => {
		await openFilled();
		says.shifts = [EVENING];
		await click(create(4));
		expect(alertText()).toBe(m.admin_refused_exists());
		expect(POST).not.toHaveBeenCalled();
		// What's there is marked, the others can go
		await click(create(3));
		expect(POST.mock.calls[0]?.[1].body.times).toEqual(TIMES.slice(1));
	});
});

describe("what was entered stays", () => {
	it("when the API refuses a row, which is marked until it's changed", async () => {
		says.shifts = [EVENING];
		POST.mockResolvedValue(
			refused(400, "VALIDATION_FAILED", ["times[1].endsAt", "capacity"]),
		);
		await openFilled();
		await click(create(3));
		// The first row wasn't sent, so the second one sent is the third
		expect(marked()).toEqual([m.admin_capacity(), cell(m.admin_shift_to(), 3)]);
		expect(rowCount()).toBe(4);
		type(cell(m.admin_shift_to(), 3), "21:00");
		expect(marked()).toEqual([m.admin_capacity()]);
		expect(field(m.admin_capacity()).value).toBe("3");
	});

	it("while another type's shifts are entered, each with its own", async () => {
		const { unmount } = await openFilled();
		unmount();
		goTo({ year: 2027, type: COOKING.id });
		await open(<NewShiftsPage />);
		expect(rowCount()).toBe(0);
		type(m.admin_capacity(), "8");
		await click(m.admin_row_add());
		type(m.admin_type(), SERVING.id);
		await pass();
		expect(rowCount()).toBe(4);
		expect(field(m.admin_capacity()).value).toBe("3");
		type(m.admin_type(), COOKING.id);
		await pass();
		expect(rowCount()).toBe(1);
		expect(field(m.admin_capacity()).value).toBe("8");
	});

	it("without a type yet, and joins the picked type's", async () => {
		const row = { date: "2027-08-12", from: "10:00", to: "11:00" };
		const rows = (count: number) =>
			Array.from({ length: count }, (_, id) => ({ ...row, id }));
		writeDraft(
			{ editionId: EDITION.id, shiftTypeId: SERVING.id },
			{ capacity: "3", rows: rows(150) },
		);
		writeDraft(
			{ editionId: EDITION.id, shiftTypeId: "" },
			{ capacity: "", rows: rows(60) },
		);
		goTo({ year: 2027 });
		await open(<NewShiftsPage />);
		expect(rowCount()).toBe(60);
		type(m.admin_type(), SERVING.id);
		await pass();
		expect(rowCount()).toBe(210);
		expect(field(m.admin_capacity()).value).toBe("3");
		// More than fit, and nothing about a pattern that isn't filled in
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("when the shift type is gone", async () => {
		await openFilled();
		POST.mockImplementation(async () => {
			says.types = [COOKING];
			return refused(400, "VALIDATION_FAILED");
		});
		await click(create(4));
		expect(marked()).toEqual([m.admin_type()]);
		expect(rowCount()).toBe(4);
		type(m.admin_type(), COOKING.id);
		await pass();
		expect(marked()).toEqual([]);
		expect(rowCount()).toBe(4);
	});

	it("when the session ends, and is back after the login", async () => {
		POST.mockResolvedValue(refused(401, "UNAUTHENTICATED"));
		const { queryClient, unmount } = await openFilled();
		await click(create(4));
		expect(queryClient.getQueryData(accountKeys.session)).toBeNull();
		unmount();

		POST.mockImplementation(async (_path: string, init: Sent) =>
			ok(save(init), 201),
		);
		await open(<NewShiftsPage />);
		expect(rowCount()).toBe(4);
		expect(field(m.admin_capacity()).value).toBe("3");
		await click(create(4));
		expect(POST.mock.calls.at(-1)?.[1].body.times).toEqual(TIMES);
		// Made, they don't come back
		cleanup();
		await open(<NewShiftsPage />);
		expect(rowCount()).toBe(0);
	});

	it("when the admin role is gone, which the account then shows", async () => {
		POST.mockResolvedValue(refused(403, "FORBIDDEN"));
		const { queryClient } = await openFilled();
		await queryClient.fetchQuery({
			queryKey: accountKeys.session,
			queryFn: () => ({ role: "admin" }),
		});
		await click(create(4));
		expect(alertText()).toBe(m.error_forbidden());
		expect(rowCount()).toBe(4);
		expect(queryClient.getQueryState(accountKeys.session)?.isInvalidated).toBe(
			true,
		);
	});
});
