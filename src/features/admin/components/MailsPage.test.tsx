import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { adminKeys } from "../api/keys";
import type { UndeliveredMail } from "../api/mails";
import {
	answerGet,
	button,
	click,
	goTo,
	NOW,
	OPEN_ORDER,
	open,
	pass,
	resetSays,
	says,
	UNDELIVERED,
} from "../testing";
import { MailsPage } from "./MailsPage";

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

const mail = (number: number, changes: Partial<UndeliveredMail> = {}) => ({
	...UNDELIVERED,
	id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(number).padStart(12, "0")}`,
	recipient: `person${number}@example.com`,
	...changes,
});

const rows = () =>
	within(screen.getByRole("table", { name: m.admin_mails_title() }))
		.getAllByRole("row")
		.slice(1)
		.map((row) => [...row.children].map(({ textContent }) => textContent));
const recipients = () =>
	screen.getAllByText(/^person\d+@/).map(({ textContent }) => textContent);

describe("the undelivered mails", () => {
	it("say what each was, whom it went to and why it didn't arrive, and lead to the order", async () => {
		await open(<MailsPage />);
		expect(rows()).toEqual([
			[
				"Tickets für eine andere Personhanno@example.com",
				"nicht angekommen: vom Mailserver abgewiesenMeldung: 550 5.1.1 <hanno@example.com>: user unknown",
				"01.02.2027, 13:02",
				"GS27-7KQ4M9",
			],
		]);
		expect(
			screen.getByRole("link", { name: "GS27-7KQ4M9" }).getAttribute("href"),
		).toContain(`/admin/bestellungen/${OPEN_ORDER.id}?`);
	});

	it("have no link when they're about no order", async () => {
		says.mails = [
			mail(1, {
				template: "magic-link",
				kind: "failed",
				reason: null,
				order: null,
			}),
			mail(2, { template: "mail-undelivered", order: null }),
		];
		await open(<MailsPage />);
		expect(rows().map(([what, , , order]) => [what, order])).toEqual([
			["Anmeldelinkperson1@example.com", "keine Bestellung verknüpft"],
			[
				"An die Orga: Mail nicht angekommenperson2@example.com",
				"keine Bestellung verknüpft",
			],
		]);
		expect(rows()[0]?.[1]).toBe("nicht angekommen: ließ sich nicht senden");
		expect(screen.queryByRole("link")).toBeNull();
	});

	it("can be of a kind this page doesn't know", async () => {
		// The second is what every plain object has
		says.mails = [
			mail(1, { template: "ticket-links" }),
			mail(2, { template: "constructor" }),
		];
		await open(<MailsPage />);
		expect(rows().map(([what]) => what)).toEqual([
			"Andere Mail (ticket-links)person1@example.com",
			"Andere Mail (constructor)person2@example.com",
		]);
	});

	it("show a reason as it is, markup included", async () => {
		const reason = `<b>554</b> ${"x".repeat(2000)}`;
		says.mails = [mail(1, { reason })];
		await open(<MailsPage />);
		expect(screen.getByText(m.admin_mail_reason({ reason }))).toBeTruthy();
	});

	it("are there in English", async () => {
		overwriteGetLocale(() => "en");
		await open(<MailsPage />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Undelivered emails",
		);
		expect(rows()[0]?.[0]).toBe("Tickets for another personhanno@example.com");
	});

	it("come in pages, which the address names", async () => {
		says.mails = Array.from({ length: 12 }, (_, index) => mail(index));
		await open(<MailsPage />);
		expect(recipients()).toHaveLength(10);
		expect(screen.getByText("1–10 von 12")).toBeTruthy();
		expect(button(m.admin_page_prev())).toHaveProperty("disabled", true);

		await click(m.admin_page_next());
		expect(recipients()).toEqual([
			"person10@example.com",
			"person11@example.com",
		]);
		expect(button(m.admin_page_next())).toHaveProperty("disabled", true);
		expect(GET.mock.calls.at(-1)?.[1].params.query).toEqual({
			offset: 10,
			limit: 10,
		});

		await click(m.admin_page_prev());
		expect(recipients()).toHaveLength(10);
	});

	it("aren't said to have all arrived when there are none", async () => {
		says.mails = [];
		await open(<MailsPage />);
		expect(screen.getByText(m.admin_mails_empty())).toBeTruthy();
	});

	it("aren't said to be none on a page behind the last one", async () => {
		goTo({ offset: 10 });
		await open(<MailsPage />);
		expect(screen.getByText(m.admin_mails_page_empty())).toBeTruthy();
		expect(screen.getByText("0–0 von 1")).toBeTruthy();
		await click(m.admin_page_prev());
		expect(rows()).toHaveLength(1);
	});

	it("may be old from the first failed try on", async () => {
		const { queryClient } = await open(<MailsPage />);
		queryClient.setDefaultOptions({ queries: { retry: 3 } });
		says.mails = null;
		void queryClient.invalidateQueries({ queryKey: adminKeys.all });
		await pass();
		expect(screen.getByRole("alert").textContent).toBe(m.admin_stale());
		expect(rows()).toHaveLength(1);
	});
});
