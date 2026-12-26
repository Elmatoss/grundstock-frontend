import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import {
	answerGet,
	BAR,
	button,
	click,
	field,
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
	says,
	type,
} from "../testing";
import { TeamsPage } from "./TeamsPage";

const { GET, POST, PUT } = vi.hoisted(() => ({
	GET: vi.fn(),
	POST: vi.fn(),
	PUT: vi.fn(),
}));
vi.mock("#/lib/api/client", () => ({ api: { GET, POST, PUT } }));

beforeEach(() => {
	vi.useFakeTimers({ now: NOW });
	overwriteGetLocale(() => "de");
	resetSays();
	GET.mockReset().mockImplementation(answerGet);
	POST.mockReset();
	PUT.mockReset();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

const rows = () =>
	within(screen.getByRole("table", { name: m.admin_tab_teams() }))
		.getAllByRole("row")
		.slice(1)
		.map((row) => row.textContent);

function typeNames(de: string, en: string) {
	type(m.admin_name_de(), de);
	type(m.admin_name_en(), en);
}

describe("TeamsPage", () => {
	it("lists the Gewerke, archived ones last", async () => {
		await open(<TeamsPage />);
		expect(rows()).toEqual([
			expect.stringMatching(/^Barbar.*aktiv/),
			expect.stringMatching(/^Küchekitchen.*aktiv/),
			expect.stringMatching(/^Garderobegarderobe.*archiviert/),
		]);
	});

	it("speaks English", async () => {
		overwriteGetLocale(() => "en");
		await open(<TeamsPage />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Teams");
		expect(rows()[1]).toMatch(/^Kitchen/);
		await click("New team");
		expect(field("Name in German")).toBeTruthy();
	});

	it("says so when there are none", async () => {
		says.teams = [];
		await open(<TeamsPage />);
		expect(screen.getByText(m.admin_teams_empty())).toBeTruthy();
	});

	it("creates one, with an address made from its name", async () => {
		const added = { ...BAR, id: "new", name: { de: "Fähre", en: "Ferry" } };
		POST.mockImplementation(async () => {
			says.teams = [...(says.teams ?? []), added];
			return ok(added, 201);
		});
		const { queryClient } = await open(<TeamsPage />);
		queryClient.setQueryData(shopKeys.all, "old");
		await click(m.admin_team_new());
		typeNames(" Fähre ", "Ferry");
		expect(field(m.admin_slug()).value).toBe("faehre");
		await click(m.admin_save());

		expect(POST).toHaveBeenCalledExactlyOnceWith(
			"/team",
			expect.objectContaining({
				body: {
					slug: "faehre",
					name: { de: "Fähre", en: "Ferry" },
					description: null,
				},
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(rows()).toHaveLength(4);
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("leaves an address alone once it's typed", async () => {
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		type(m.admin_slug(), "fluss");
		typeNames("Fähre", "Ferry");
		expect(field(m.admin_slug()).value).toBe("fluss");
	});

	it("needs a description in both languages or in neither", async () => {
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Fähre", "Ferry");
		type(m.admin_description_de(), "Über den Fluss");
		await click(m.admin_save());
		expect(field(m.admin_description_en()).validity.valueMissing).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("edits and archives one", async () => {
		PUT.mockImplementation(async () => {
			says.teams = [BAR, OLD_TEAM, { ...KITCHEN, archivedAt: "2027-02-01" }];
			return ok(KITCHEN);
		});
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_name_en(), "Kitchen crew");
		fireEvent.click(screen.getByRole("checkbox"));
		await click(m.admin_save());

		expect(PUT).toHaveBeenCalledExactlyOnceWith(
			"/team/{id}",
			expect.objectContaining({
				params: { path: { id: KITCHEN.id } },
				body: {
					// Stable, though the name would make another one
					slug: "kitchen",
					archived: true,
					name: { de: "Küche", en: "Kitchen crew" },
					description: null,
				},
			}),
		);
		expect(rows().at(-1)).toMatch(/^Küche.*archiviert/);
	});

	it("brings an archived one back", async () => {
		PUT.mockResolvedValue(ok(OLD_TEAM));
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Garderobe" }));
		fireEvent.click(screen.getByRole("checkbox"));
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body.archived).toBe(false);
	});

	it("doesn't undo what another admin changed meanwhile", async () => {
		PUT.mockResolvedValue(ok(KITCHEN));
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_name_en(), "Kitchen crew");
		says.teams = [
			BAR,
			{ ...KITCHEN, slug: "food", archivedAt: "2027-02-01T12:00:00Z" },
		];
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			slug: "food",
			archived: true,
			name: { de: "Küche", en: "Kitchen crew" },
			description: null,
		});
	});

	it("doesn't undo what another admin changed in the other language", async () => {
		const described = {
			...KITCHEN,
			description: { de: "Kochen", en: "Cook" },
		};
		says.teams = [described];
		PUT.mockResolvedValue(ok(KITCHEN));
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_name_en(), "Kitchen crew");
		type(m.admin_description_de(), "Kochen und spülen");
		says.teams = [
			{
				...described,
				name: { de: "Großküche", en: "Kitchen" },
				description: { de: "Kochen", en: "Cook for all" },
			},
		];
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toMatchObject({
			name: { de: "Großküche", en: "Kitchen crew" },
			description: { de: "Kochen und spülen", en: "Cook for all" },
		});
	});

	it("shows a change at once, for the next one to start from", async () => {
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_slug(), "food");
		PUT.mockImplementation(async () => {
			// The list takes its time from here on
			GET.mockImplementation(() => new Promise(() => {}));
			return ok({ ...KITCHEN, slug: "food" });
		});
		await click(m.admin_save());
		await click(m.admin_edit_item({ name: "Küche" }));
		expect(field(m.admin_slug()).value).toBe("food");
	});

	it("can be changed back after a lost answer", async () => {
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		PUT.mockImplementationOnce(() => {
			says.teams = [BAR, { ...KITCHEN, slug: "food" }];
			return lost();
		}).mockResolvedValue(ok(KITCHEN));
		type(m.admin_slug(), "food");
		await click(m.admin_save());
		type(m.admin_slug(), KITCHEN.slug);
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.slug).toBe(KITCHEN.slug);
	});

	it("forgets what an earlier form tried", async () => {
		PUT.mockResolvedValueOnce(
			refused(409, "TEAM_SLUG_TAKEN"),
		).mockResolvedValue(ok(KITCHEN));
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_slug(), "bar");
		await click(m.admin_save());
		await click(m.admin_cancel());
		await click(m.admin_edit_item({ name: "Küche" }));
		says.teams = [BAR, { ...KITCHEN, slug: "food" }];
		type(m.admin_name_en(), "Kitchen crew");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body).toMatchObject({
			slug: "food",
			name: { de: "Küche", en: "Kitchen crew" },
		});
	});

	it("changes nothing without knowing how it is now", async () => {
		await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		type(m.admin_name_en(), "Kitchen crew");
		says.teams = null;
		await click(m.admin_save());
		expect(screen.getByRole("alert").textContent).toBe(
			m.admin_refused_list_unknown(),
		);
		expect(PUT).not.toHaveBeenCalled();
		expect(field(m.admin_name_en()).value).toBe("Kitchen crew");
	});

	it("takes only an address that the API takes", async () => {
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Fähre", "Ferry");
		type(m.admin_slug(), "Die Fähre");
		await click(m.admin_save());
		expect(field(m.admin_slug()).validity.patternMismatch).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("shows that one is still being saved when another is opened", async () => {
		PUT.mockImplementation(() => new Promise(() => {}));
		const { queryClient } = await open(<TeamsPage />);
		await click(m.admin_edit_item({ name: "Küche" }));
		await click(m.admin_save());
		// Away and back, while the answer is out
		cleanup();
		await open(<TeamsPage />, queryClient);
		await click(m.admin_edit_item({ name: "Bar" }));
		expect(button(m.admin_save()).hasAttribute("disabled")).toBe(true);
	});

	it("marks an address that's taken and keeps what was typed", async () => {
		POST.mockResolvedValue(refused(409, "TEAM_SLUG_TAKEN"));
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Bar", "Second bar");
		await click(m.admin_save());

		expect(marked()).toEqual([m.admin_slug()]);
		expect(screen.getByRole("alert").textContent).toBe(
			m.error_team_slug_taken(),
		);
		expect(field(m.admin_name_en()).value).toBe("Second bar");
	});

	it.each([
		["name.en", () => [m.admin_name_en()]],
		["slug", () => [m.admin_slug()]],
		["description.de", () => [m.admin_description_de()]],
		["description", () => [m.admin_description_de(), m.admin_description_en()]],
	])("marks what VALIDATION_FAILED names: %s", async (path, labels) => {
		POST.mockResolvedValue(refused(400, "VALIDATION_FAILED", [path]));
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Fähre", "Ferry");
		await click(m.admin_save());
		expect(marked()).toEqual(labels());
		expect(field(m.admin_name_de()).value).toBe("Fähre");
	});

	it("sends once on a double click", async () => {
		POST.mockImplementation(
			() => new Promise((answer) => setTimeout(answer, 50, ok(BAR, 201))),
		);
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Fähre", "Ferry");
		const save = button(m.admin_save());
		fireEvent.click(save);
		fireEvent.click(save);
		await pass(100);
		expect(POST).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("says that a lost answer may still have worked", async () => {
		POST.mockImplementation(lost);
		await open(<TeamsPage />);
		await click(m.admin_team_new());
		typeNames("Fähre", "Ferry");
		GET.mockClear();
		await click(m.admin_save());
		expect(screen.getByRole("alert").textContent).toBe(
			m.admin_outcome_unknown(),
		);
		expect(field(m.admin_name_de()).value).toBe("Fähre");
		expect(GET).toHaveBeenCalledWith("/team", expect.anything());
	});
});
