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
					transferEndsAt: null,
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
			transferEndsAt: null,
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
			transferEndsAt: null,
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
			transferEndsAt: null,
		});
	});

	describe("until when transfers are possible", () => {
		// 23 days before the start: 20 July, 16:00 in Berlin
		const LATEST = "2027-07-20T14:00:00.000Z";

		async function openEdit(transferEndsAt: string | null = null) {
			says.editions = [{ ...EDITION, transferEndsAt }];
			PUT.mockResolvedValue(ok(EDITION));
			await open(<EditionsPage />);
			await click(m.admin_edit_item({ name: 2027 }));
		}
		const sent = () => PUT.mock.calls[0]?.[1].body.transferEndsAt;

		it("is shown in the list", async () => {
			says.editions = [EDITION, { ...HIDDEN_EDITION, transferEndsAt: LATEST }];
			await open(<EditionsPage />);
			const [, without, withDate] = within(
				screen.getByRole("table"),
			).getAllByRole("row");
			expect(without?.textContent).not.toContain("20. Juli");
			expect(withDate?.textContent).toContain("20. Juli 2027 um 16:00");
		});

		it("can be set up to 23 days before the start", async () => {
			await openEdit();
			type(m.admin_edition_transfer(), "2027-07-20T16:00");
			await click(m.admin_save());
			expect(sent()).toBe(LATEST);
		});

		it("can be taken back", async () => {
			await openEdit(LATEST);
			expect(field(m.admin_edition_transfer()).value).toBe("2027-07-20T16:00");
			type(m.admin_edition_transfer(), "");
			await click(m.admin_save());
			expect(sent()).toBeNull();
		});

		it("goes back as it came when only something else is changed", async () => {
			const exact = "2027-07-01T21:59:59.000Z";
			await openEdit(exact);
			type(m.admin_edition_end(), "2027-08-15T20:00");
			await click(m.admin_save());
			expect(sent()).toBe(exact);
		});

		it("stays when the edition is published or hidden", async () => {
			says.editions = [{ ...EDITION, transferEndsAt: LATEST }];
			PUT.mockResolvedValue(ok(EDITION));
			await open(<EditionsPage />);
			await click(m.admin_hide_item({ name: 2027 }));
			await click(m.admin_hide());
			expect(PUT.mock.calls[0]?.[1].body).toEqual({ published: false });
		});

		it.each([
			[
				"too late",
				"2027-07-20T16:01",
				"Spätestens Dienstag, 20. Juli 2027 um 16:00",
			],
			[
				"skipped by the clock change",
				"2027-03-28T02:30",
				m.admin_time_skipped(),
			],
		])("isn't sent when it's %s", async (_, typed, text) => {
			await openEdit();
			type(m.admin_edition_transfer(), typed);
			await click(m.admin_save());
			expect(marked()).toEqual([m.admin_edition_transfer()]);
			expect(screen.getByRole("dialog").textContent).toContain(text);
			expect(PUT).not.toHaveBeenCalled();
		});

		it("is marked when a start that moves forward makes it too late", async () => {
			await openEdit(LATEST);
			type(m.admin_edition_start(), "2027-08-11T16:00");
			await click(m.admin_save());
			expect(marked()).toEqual([m.admin_edition_transfer()]);
			expect(PUT).not.toHaveBeenCalled();
		});

		it("is marked when the API refuses it", async () => {
			await openEdit();
			PUT.mockResolvedValue(
				refused(400, "VALIDATION_FAILED", ["transferEndsAt"]),
			);
			type(m.admin_edition_transfer(), "2027-07-01T12:00");
			await click(m.admin_save());
			expect(marked()).toEqual([m.admin_edition_transfer()]);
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
