import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import {
	answerGet,
	button,
	click,
	EDITION,
	field,
	HIDDEN_EDITION,
	lost,
	marked,
	NOW,
	ok,
	open,
	refused,
	resetSays,
	says,
	type,
} from "../testing";
import { EditionsPage } from "./EditionsPage";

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

async function openNew(year: string, start: string, end: string) {
	const { queryClient } = await open(<EditionsPage />);
	queryClient.setQueryData(shopKeys.all, "old");
	await click(m.admin_edition_new());
	type(m.admin_year(), year);
	type(m.admin_edition_start(), start);
	type(m.admin_edition_end(), end);
	await click(m.admin_save());
	return queryClient;
}

describe("EditionsPage", () => {
	it("lists the festivals and whether they're published", async () => {
		await open(<EditionsPage />);
		const rows = within(screen.getByRole("table")).getAllByRole("row");
		expect(rows.map((row) => row.textContent)).toEqual([
			expect.anything(),
			expect.stringMatching(/^2026.*veröffentlicht/),
			expect.stringMatching(/^2027.*veröffentlicht/),
			expect.stringMatching(/^2028.*verborgen/),
		]);
	});

	it("creates one with Berlin's times", async () => {
		const added = { ...HIDDEN_EDITION, id: "new", year: 2029 };
		POST.mockImplementation(async () => {
			says.editions = [EDITION, added];
			return ok(added, 201);
		});
		const queryClient = await openNew(
			"2029",
			"2029-08-09T16:00",
			"2029-08-12T18:00",
		);
		expect(POST).toHaveBeenCalledExactlyOnceWith(
			"/edition",
			expect.objectContaining({
				body: {
					year: 2029,
					startsAt: "2029-08-09T14:00:00.000Z",
					endsAt: "2029-08-12T16:00:00.000Z",
				},
			}),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(button(m.admin_edit_item({ name: 2029 }))).toBeTruthy();
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("takes no year that can only be a slip", async () => {
		await openNew("2029", "2029-08-09T16:00", "0029-08-12T18:00");
		expect(field(m.admin_edition_end()).validity.rangeUnderflow).toBe(true);
		expect(POST).not.toHaveBeenCalled();
	});

	it("marks what VALIDATION_FAILED names", async () => {
		POST.mockResolvedValue(
			refused(400, "VALIDATION_FAILED", ["year", "startsAt", "endsAt"]),
		);
		await openNew("2029", "2029-08-09T16:00", "2029-08-12T18:00");
		expect(marked()).toEqual([
			m.admin_year(),
			m.admin_edition_start(),
			m.admin_edition_end(),
		]);
		expect(field(m.admin_year()).value).toBe("2029");
	});

	it.each([
		[
			"an end before the start",
			["2029", "2029-08-09T16:00", "2029-08-09T15:00"],
			() => [m.admin_edition_end()],
		],
		[
			"a start in another year",
			["2029", "2028-08-09T16:00", "2029-08-12T18:00"],
			() => [m.admin_edition_start()],
		],
		[
			"a time that the clock change skips",
			["2029", "2029-03-25T02:30", "2029-08-12T18:00"],
			() => [m.admin_edition_start()],
		],
	] as const)("marks %s without sending it", async (_, typed, labels) => {
		await openNew(...(typed as [string, string, string]));
		expect(marked()).toEqual(labels());
		expect(POST).not.toHaveBeenCalled();
	});

	it("marks a year that's taken and keeps what was typed", async () => {
		POST.mockResolvedValue(refused(409, "EDITION_YEAR_TAKEN"));
		await openNew("2027", "2027-08-09T16:00", "2027-08-12T18:00");
		expect(marked()).toEqual([m.admin_year()]);
		expect(field(m.admin_edition_start()).value).toBe("2027-08-09T16:00");
	});

	it("sends an unchanged time back as it came", async () => {
		PUT.mockImplementation(async () => {
			says.editions = [EDITION];
			return ok(EDITION);
		});
		const { queryClient } = await open(<EditionsPage />);
		queryClient.setQueryData(shopKeys.all, "old");
		await click(m.admin_edit_item({ name: 2027 }));
		type(m.admin_edition_end(), "2027-08-15T20:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			year: 2027,
			startsAt: EDITION.startsAt,
			endsAt: "2027-08-15T18:00:00.000Z",
		});
		// Loaded again, not only the one that was answered
		expect(
			screen.queryByRole("button", { name: m.admin_edit_item({ name: 2026 }) }),
		).toBeNull();
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);
	});

	it("doesn't undo what another admin changed meanwhile", async () => {
		PUT.mockResolvedValue(ok(EDITION));
		await open(<EditionsPage />);
		await click(m.admin_edit_item({ name: 2027 }));
		says.editions = [{ ...EDITION, startsAt: "2027-08-11T14:00:00.000Z" }];
		type(m.admin_edition_end(), "2027-08-15T20:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[0]?.[1].body).toEqual({
			year: 2027,
			startsAt: "2027-08-11T14:00:00.000Z",
			endsAt: "2027-08-15T18:00:00.000Z",
		});
	});

	it("shows a change at once, for the next one to start from", async () => {
		await open(<EditionsPage />);
		PUT.mockImplementationOnce(async () => {
			// The list takes its time from here on
			GET.mockImplementation(() => new Promise(() => {}));
			return ok({ ...EDITION, endsAt: "2027-08-15T18:00:00.000Z" });
		}).mockResolvedValue(ok({ ...EDITION, publishedAt: null }));
		await click(m.admin_edit_item({ name: 2027 }));
		type(m.admin_edition_end(), "2027-08-15T20:00");
		await click(m.admin_save());
		await click(m.admin_edit_item({ name: 2027 }));
		expect(field(m.admin_edition_end()).value).toBe("2027-08-15T20:00");
		await click(m.admin_cancel());
		await click(m.admin_hide_item({ name: 2027 }));
		await click(m.admin_hide());
		expect(button(m.admin_publish_item({ name: 2027 }))).toBeTruthy();
	});

	it("can be changed back after a lost answer", async () => {
		await open(<EditionsPage />);
		await click(m.admin_edit_item({ name: 2027 }));
		const end = field(m.admin_edition_end()).value;
		PUT.mockImplementationOnce(() => {
			says.editions = [{ ...EDITION, endsAt: "2027-08-15T18:00:00.000Z" }];
			return lost();
		}).mockResolvedValue(ok(EDITION));
		type(m.admin_edition_end(), "2027-08-15T20:00");
		await click(m.admin_save());
		type(m.admin_edition_end(), end);
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body.endsAt).toBe(EDITION.endsAt);
	});

	it("forgets what an earlier form tried", async () => {
		PUT.mockResolvedValueOnce(
			refused(409, "EDITION_YEAR_TAKEN"),
		).mockResolvedValue(ok(EDITION));
		await open(<EditionsPage />);
		await click(m.admin_edit_item({ name: 2027 }));
		type(m.admin_edition_end(), "2027-08-15T20:00");
		await click(m.admin_save());
		await click(m.admin_cancel());
		await click(m.admin_edit_item({ name: 2027 }));
		const endsAt = "2027-08-15T10:00:00.000Z";
		says.editions = [{ ...EDITION, endsAt }];
		type(m.admin_edition_start(), "2027-08-11T16:00");
		await click(m.admin_save());
		expect(PUT.mock.calls[1]?.[1].body).toEqual({
			year: 2027,
			startsAt: "2027-08-11T14:00:00.000Z",
			endsAt,
		});
	});

	it("publishes and hides after a confirmation", async () => {
		PUT.mockImplementation(async () => {
			const published = { ...HIDDEN_EDITION, publishedAt: EDITION.startsAt };
			says.editions = [EDITION, published];
			return ok(published);
		});
		const { queryClient } = await open(<EditionsPage />);
		queryClient.setQueryData(shopKeys.all, "old");
		await click(m.admin_publish_item({ name: 2028 }));
		expect(PUT).not.toHaveBeenCalled();
		await click(m.admin_publish());
		expect(button(m.admin_hide_item({ name: 2028 }))).toBeTruthy();
		// Loaded again, not only the one that was answered
		expect(
			screen.queryByRole("button", { name: m.admin_edit_item({ name: 2026 }) }),
		).toBeNull();
		expect(queryClient.getQueryState(shopKeys.all)?.isInvalidated).toBe(true);

		await click(m.admin_hide_item({ name: 2027 }));
		await click(m.admin_hide());
		expect(PUT.mock.calls.map(([, init]) => [init.params, init.body])).toEqual([
			[{ path: { id: HIDDEN_EDITION.id } }, { published: true }],
			[{ path: { id: EDITION.id } }, { published: false }],
		]);
	});
});
