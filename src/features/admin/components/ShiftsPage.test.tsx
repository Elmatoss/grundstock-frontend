import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import {
	answerGet,
	BAR,
	button,
	COOKING,
	click,
	EDITION,
	EVENING,
	field,
	goTo,
	KITCHEN,
	lost,
	marked,
	NOW,
	OLD_TEAM,
	ok,
	open,
	pass,
	refused,
	resetSays,
	SERVING,
	says,
	type,
} from "../testing";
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

const card = (name: string) => within(screen.getByRole("article", { name }));
const options = (label: string) =>
	[...screen.getByLabelText<HTMLSelectElement>(label).options].map(
		({ text }) => text,
	);
const eveningName = () => {
	const time = card("Ausschank").getAllByRole("cell")[0]?.textContent;
	return `Ausschank, ${time}`;
};

async function openNewType() {
	const view = await open(<ShiftsPage />);
	await click(m.admin_type_new());
	type(m.admin_team(), KITCHEN.id);
	type(m.admin_name_de(), "Abwasch");
	type(m.admin_name_en(), "Dishes");
	return view;
}

describe("the shift types", () => {
	it("are listed by Gewerk, with their shifts on Berlin's clocks", async () => {
		await open(<ShiftsPage />);
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual(["Bar", "Küche"]);
		const [time, places] = card("Ausschank").getAllByRole("cell");
		expect(time?.textContent).toMatch(/18:00.*22:00/);
		expect(places?.textContent).toBe("2 von 5");
		expect(card("Kochen").getByText(m.admin_shifts_empty())).toBeTruthy();
	});

	it("are there in English", async () => {
		overwriteGetLocale(() => "en");
		await open(<ShiftsPage />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Shifts",
		);
		expect(card("Serving").getByText("2 of 5")).toBeTruthy();
	});

	it("are another year's when it's picked", async () => {
		await open(<ShiftsPage />);
		expect(options(m.admin_edition())).toEqual([
			"2026",
			"2027",
			"2028 (verborgen)",
		]);
		type(m.admin_edition(), "2028");
		await pass();
		expect(screen.getByText(m.admin_types_empty())).toBeTruthy();
	});

	it("wait for a festival when there's none", async () => {
		says.editions = [];
		await open(<ShiftsPage />);
		expect(screen.getByText(m.admin_no_edition())).toBeTruthy();
	});

	it("can be added, though not to an archived Gewerk", async () => {
		const added = { ...COOKING, id: "new", name: { de: "Abwasch", en: "" } };
		POST.mockImplementation(async () => {
			says.types = [SERVING, COOKING, added];
			return ok(added, 201);
		});
		const { queryClient } = await openNewType();
		queryClient.setQueryData(shopKeys.all, "old");
		expect(options(m.admin_team())).toEqual([
			m.admin_team_choose(),
			"Bar",
			"Küche",
		]);
		type(m.admin_requirement(), "mittelgschaftler");
		await click(m.admin_save());

		expect(POST).toHaveBeenCalledExactlyOnceWith(
			"/shift-type",
			expect.objectContaining({
				body: {
					editionId: EDITION.id,
					teamId: KITCHEN.id,
					name: { de: "Abwasch", en: "Dishes" },
					description: null,
					requirement: "mittelgschaftler",
				},
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(card("Abwasch")).toBeTruthy();
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("aren't sent to a Gewerk that was archived meanwhile", async () => {
		const { queryClient } = await openNewType();
		says.teams = [BAR, { ...KITCHEN, archivedAt: "2027-02-01T12:00:00Z" }];
		await queryClient.invalidateQueries();
		await pass();
		await click(m.admin_save());

		expect(POST).not.toHaveBeenCalled();
		expect(marked()).toEqual([m.admin_team()]);
		expect(field(m.admin_team()).value).toBe(KITCHEN.id);
		expect(field(m.admin_name_de()).value).toBe("Abwasch");
	});

	it("mark a Gewerk that the API refuses because it was archived", async () => {
		await openNewType();
		POST.mockImplementation(async () => {
			says.teams = [BAR, { ...KITCHEN, archivedAt: "2027-02-01T12:00:00Z" }];
			return refused(400, "VALIDATION_FAILED");
		});
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_team()]);
		expect(field(m.admin_name_de()).value).toBe("Abwasch");
		// And it's no longer offered
		type(m.admin_team(), BAR.id);
		expect(options(m.admin_team())).toEqual([m.admin_team_choose(), "Bar"]);
		expect(marked()).toEqual([]);
	});

	it("are there with a Gewerk that another admin has just added", async () => {
		const ferry = { ...BAR, id: "ferry", name: { de: "Fähre", en: "Ferry" } };
		PUT.mockImplementation(async () => {
			says.teams = [BAR, KITCHEN, ferry];
			says.types = [SERVING, { ...COOKING, id: "x", teamId: ferry.id }];
			return ok(EVENING);
		});
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: eveningName() }));
		await click(m.admin_save());
		expect(screen.getByRole("heading", { name: "Fähre" })).toBeTruthy();
	});

	it("need a Gewerk", async () => {
		await openNewType();
		type(m.admin_team(), "");
		await click(m.admin_save());
		expect(field(m.admin_team()).validity.valueMissing).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("keep a requirement that another admin changed meanwhile", async () => {
		PUT.mockResolvedValue(ok(COOKING));
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		says.types = [SERVING, { ...COOKING, requirement: "standard" }];
		type(m.admin_name_en(), "Cooking dinner");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toMatchObject({
			name: { de: "Kochen", en: "Cooking dinner" },
			requirement: "standard",
		});
	});

	it("show a change at once, for the next one to start from", async () => {
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		type(m.admin_name_en(), "Cooking dinner");
		PUT.mockImplementation(async () => {
			// The list takes its time from here on
			GET.mockImplementation(() => new Promise(() => {}));
			return ok({
				...COOKING,
				name: { de: "Kochen", en: "Cooking dinner" },
			});
		});
		await click(m.admin_save());
		await click(m.admin_edit_item({ name: "Kochen" }));
		expect(field(m.admin_name_en()).value).toBe("Cooking dinner");
	});

	it("can be changed back after a lost answer", async () => {
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		const name = { de: "Kochen", en: "Cooking dinner" };
		PUT.mockImplementationOnce(() => {
			says.types = [SERVING, { ...COOKING, name }];
			return lost();
		}).mockResolvedValue(ok(COOKING));
		type(m.admin_name_en(), name.en);
		await click(m.admin_save());
		type(m.admin_name_en(), COOKING.name.en);
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.name).toEqual(COOKING.name);
	});

	it("forget what an earlier form tried", async () => {
		PUT.mockResolvedValueOnce(
			refused(400, "VALIDATION_FAILED", ["name.en"]),
		).mockResolvedValue(ok(COOKING));
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		type(m.admin_name_en(), "Cooking dinner");
		await click(m.admin_save());
		await click(m.admin_cancel());
		await click(m.admin_edit_item({ name: "Kochen" }));
		says.types = [SERVING, { ...COOKING, name: { de: "Kochen", en: "Cooks" } }];
		type(m.admin_name_de(), "Abendessen");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.name).toEqual({
			de: "Abendessen",
			en: "Cooks",
		});
	});

	it("can stay in an archived Gewerk while they're edited", async () => {
		says.types = [{ ...COOKING, teamId: OLD_TEAM.id }];
		PUT.mockResolvedValue(ok(COOKING));
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		expect(options(m.admin_team())).toContain("Garderobe (archiviert)");
		type(m.admin_name_en(), "Cooking dinner");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1]).toMatchObject({
			params: { path: { id: COOKING.id } },
			body: {
				teamId: OLD_TEAM.id,
				name: { de: "Kochen", en: "Cooking dinner" },
				requirement: "mittelgschaftler",
			},
		});
	});

	it("keep their requirement once they have shifts", async () => {
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Ausschank" }));
		expect(field(m.admin_requirement()).disabled).toBe(true);
		await click(m.admin_cancel());
		await click(m.admin_edit_item({ name: "Kochen" }));
		expect(field(m.admin_requirement()).disabled).toBe(false);
	});

	it("mark the requirement when someone added a shift meanwhile", async () => {
		PUT.mockImplementation(async () => {
			says.shifts = [EVENING, { ...EVENING, id: "x", shiftTypeId: COOKING.id }];
			return refused(409, "SHIFT_TYPE_IN_USE");
		});
		await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: "Kochen" }));
		type(m.admin_name_en(), "Cooking dinner");
		type(m.admin_requirement(), "standard");
		await click(m.admin_save());

		expect(marked()).toEqual([m.admin_requirement()]);
		expect(field(m.admin_name_en()).value).toBe("Cooking dinner");
		// Still open to be set back
		expect(field(m.admin_requirement()).disabled).toBe(false);
	});

	it("mark what VALIDATION_FAILED names", async () => {
		POST.mockResolvedValue(
			refused(400, "VALIDATION_FAILED", ["name.en", "teamId"]),
		);
		await openNewType();
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_team(), m.admin_name_en()]);
		expect(field(m.admin_name_en()).value).toBe("Dishes");
	});

	it("aren't added twice after a lost answer", async () => {
		POST.mockImplementation(() => {
			says.types = [
				SERVING,
				{
					...COOKING,
					name: { de: "Abwasch", en: "Dishes" },
					requirement: "standard",
				},
			];
			return lost();
		});
		await openNewType();
		await click(m.admin_save());
		expect(screen.getByRole("alert").textContent).toBe(
			m.admin_outcome_unknown(),
		);
		await click(m.admin_save());
		expect(screen.getByRole("alert").textContent).toBe(
			m.admin_refused_exists(),
		);
		expect(POST).toHaveBeenCalledTimes(1);
	});

	it("can be deleted while they have no shifts", async () => {
		DELETE.mockImplementation(async () => {
			says.types = [SERVING];
			return ok(undefined, 204);
		});
		await open(<ShiftsPage />);
		expect(
			button(m.admin_delete_item({ name: "Ausschank" })).hasAttribute(
				"disabled",
			),
		).toBe(true);
		await click(m.admin_delete_item({ name: "Kochen" }));
		expect(DELETE).not.toHaveBeenCalled();
		await click(m.admin_delete());
		expect(DELETE).toHaveBeenCalledExactlyOnceWith(
			"/shift-type/{id}",
			expect.objectContaining({ params: { path: { id: COOKING.id } } }),
		);
		expect(screen.queryByRole("article", { name: "Kochen" })).toBeNull();
	});

	it("are gone as asked when someone else was faster", async () => {
		DELETE.mockResolvedValue(refused(404, "NOT_FOUND"));
		await open(<ShiftsPage />);
		await click(m.admin_delete_item({ name: "Kochen" }));
		await click(m.admin_delete());
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("stay when the API refuses to delete them", async () => {
		DELETE.mockResolvedValue(refused(409, "SHIFT_TYPE_IN_USE"));
		await open(<ShiftsPage />);
		await click(m.admin_delete_item({ name: "Kochen" }));
		await click(m.admin_delete());
		expect(screen.getByRole("alert").textContent).toBe(
			m.error_shift_type_in_use(),
		);
	});
});

describe("a shift", () => {
	async function openShift() {
		const view = await open(<ShiftsPage />);
		await click(m.admin_edit_item({ name: eveningName() }));
		return view;
	}

	it("can be moved past midnight", async () => {
		PUT.mockResolvedValue(ok(EVENING));
		const { queryClient } = await openShift();
		queryClient.setQueryData(shopKeys.all, "old");
		type(m.admin_shift_from(), "22:00");
		type(m.admin_shift_to(), "02:00");
		expect(screen.getByText(m.admin_next_day())).toBeTruthy();
		type(m.admin_capacity(), "3");
		await click(m.admin_save());

		expect(PUT).toHaveBeenCalledExactlyOnceWith(
			"/shift/{id}",
			expect.objectContaining({
				params: { path: { id: EVENING.id } },
				body: {
					startsAt: "2027-08-12T20:00:00.000Z",
					endsAt: "2027-08-13T00:00:00.000Z",
					capacity: 3,
				},
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("keeps its instants while only the places change", async () => {
		// The second 02:30 of that night, which the fields can't tell from the first
		const night = {
			...EVENING,
			startsAt: "2027-10-31T01:30:00.000Z",
			endsAt: "2027-10-31T05:00:00.000Z",
		};
		says.shifts = [night];
		PUT.mockResolvedValue(ok(night));
		await openShift();
		type(m.admin_capacity(), "9");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			startsAt: night.startsAt,
			endsAt: night.endsAt,
			capacity: 9,
		});
	});

	it("isn't moved back when another admin moved it meanwhile", async () => {
		PUT.mockResolvedValue(ok(EVENING));
		await openShift();
		const moved = {
			startsAt: "2027-08-13T16:00:00.000Z",
			endsAt: "2027-08-13T20:00:00.000Z",
		};
		says.shifts = [{ ...EVENING, ...moved }];
		type(m.admin_capacity(), "9");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({ ...moved, capacity: 9 });
	});

	it("keeps its start and end together when another admin moved it", async () => {
		PUT.mockResolvedValue(ok(EVENING));
		await openShift();
		says.shifts = [
			{
				...EVENING,
				startsAt: "2027-08-11T16:00:00.000Z",
				endsAt: "2027-08-11T20:00:00.000Z",
				capacity: 7,
			},
		];
		type(m.admin_shift_to(), "23:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			startsAt: EVENING.startsAt,
			endsAt: "2027-08-12T21:00:00.000Z",
			capacity: 7,
		});
	});

	it("can be changed back after a lost answer", async () => {
		await openShift();
		PUT.mockImplementationOnce(() => {
			says.shifts = [{ ...EVENING, capacity: 9 }];
			return lost();
		}).mockResolvedValue(ok(EVENING));
		type(m.admin_capacity(), "9");
		await click(m.admin_save());
		type(m.admin_capacity(), "5");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.capacity).toBe(5);
	});

	it("shows a change at once, for the next one to start from", async () => {
		await openShift();
		PUT.mockImplementation(async () => {
			// The list takes its time from here on
			GET.mockImplementation(() => new Promise(() => {}));
			return ok({ ...EVENING, capacity: 9 });
		});
		type(m.admin_capacity(), "9");
		await click(m.admin_save());
		await click(m.admin_edit_item({ name: eveningName() }));
		expect(field(m.admin_capacity()).value).toBe("9");
	});

	it.each(["0", "1001", "2.5", ""])("takes no %j places", async (places) => {
		await openShift();
		type(m.admin_capacity(), places);
		await click(m.admin_save());
		expect(field(m.admin_capacity()).validity.valid).toBe(false);
		expect(PUT).not.toHaveBeenCalled();
	});

	it("forgets what an earlier form tried", async () => {
		PUT.mockResolvedValueOnce(
			refused(409, "CAPACITY_TOO_LOW"),
		).mockResolvedValue(ok(EVENING));
		await openShift();
		type(m.admin_capacity(), "1");
		await click(m.admin_save());
		await click(m.admin_cancel());
		await click(m.admin_edit_item({ name: eveningName() }));
		says.shifts = [{ ...EVENING, capacity: 7 }];
		type(m.admin_shift_to(), "23:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body).toEqual({
			startsAt: EVENING.startsAt,
			endsAt: "2027-08-12T21:00:00.000Z",
			capacity: 7,
		});
	});

	it("marks a time that the clock change skips", async () => {
		await openShift();
		type(m.admin_shift_date(), "2027-03-28");
		type(m.admin_shift_from(), "02:30");
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_shift_from()]);
		expect(PUT).not.toHaveBeenCalled();
	});

	it("marks the places when more are taken by now", async () => {
		PUT.mockImplementation(async () => {
			says.shifts = [{ ...EVENING, taken: 4 }];
			return refused(409, "CAPACITY_TOO_LOW");
		});
		await openShift();
		type(m.admin_shift_to(), "23:00");
		type(m.admin_capacity(), "3");
		await click(m.admin_save());

		expect(marked()).toEqual([m.admin_capacity()]);
		expect(screen.getByText(m.admin_capacity_taken({ taken: 4 }))).toBeTruthy();
		expect(screen.getByRole("alert").textContent).toBe(
			m.error_capacity_too_low(),
		);
		expect(field(m.admin_capacity()).value).toBe("3");
		expect(field(m.admin_shift_to()).value).toBe("23:00");
	});

	it("marks what VALIDATION_FAILED names", async () => {
		PUT.mockResolvedValue(refused(400, "VALIDATION_FAILED", ["endsAt"]));
		await openShift();
		await click(m.admin_save());
		expect(marked()).toEqual([m.admin_shift_to()]);
	});

	it("is changed once on a double click", async () => {
		PUT.mockImplementation(
			() => new Promise((answer) => setTimeout(answer, 50, ok(EVENING))),
		);
		await openShift();
		const save = button(m.admin_save());
		fireEvent.click(save);
		fireEvent.click(save);
		await pass();
		// Under way, it can't be closed or sent again
		expect(button(m.admin_cancel()).hasAttribute("disabled")).toBe(true);
		await pass(100);
		expect(PUT).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("can be deleted", async () => {
		DELETE.mockImplementation(async () => {
			says.shifts = [];
			return ok(undefined, 204);
		});
		await open(<ShiftsPage />);
		await click(m.admin_delete_item({ name: eveningName() }));
		await click(m.admin_delete());
		expect(DELETE).toHaveBeenCalledExactlyOnceWith(
			"/shift/{id}",
			expect.objectContaining({ params: { path: { id: EVENING.id } } }),
		);
		expect(card("Ausschank").getByText(m.admin_shifts_empty())).toBeTruthy();
	});

	it("is gone as asked when someone else was faster", async () => {
		DELETE.mockResolvedValue(refused(404, "NOT_FOUND"));
		await open(<ShiftsPage />);
		await click(m.admin_delete_item({ name: eveningName() }));
		await click(m.admin_delete());
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("stays when someone picked it", async () => {
		DELETE.mockResolvedValue(refused(409, "SHIFT_IN_USE"));
		await open(<ShiftsPage />);
		await click(m.admin_delete_item({ name: eveningName() }));
		await click(m.admin_delete());
		expect(screen.getByRole("alert").textContent).toBe(m.error_shift_in_use());
	});
});
