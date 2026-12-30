import { focusManager } from "@tanstack/react-query";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type Account,
	accountKeys,
	forgetAccount,
} from "#/features/account/api/account";
import {
	button,
	click,
	field,
	lost,
	NOW,
	ok,
	open,
	pass,
	refused,
	type,
} from "#/features/admin/testing";
import { orderKeys } from "#/features/order/api/order";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { managedTicketQueryOptions, ticketKeys } from "../api/ticket";
import type { AccountTicket } from "../types";
import { AccountTicketsPage } from "./AccountTicketsPage";

const { GET, PUT } = vi.hoisted(() => ({ GET: vi.fn(), PUT: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET, PUT } }));
vi.mock(
	"@tanstack/react-router",
	async () => (await import("#/features/admin/testing")).fakeRouter,
);

const VERA: Account = {
	id: "vera",
	email: "vera@example.com",
	firstName: "Vera",
	lastName: "Visitor",
	locale: "de",
	role: "visitor",
};
const OWN: AccountTicket = {
	id: "ticket-vera",
	code: "VERA00000001",
	status: "valid",
	own: true,
	holder: { firstName: "Vera", lastName: "Visitor", email: VERA.email },
	product: {
		kind: "ticket",
		name: { de: "Festivalticket", en: "Festival ticket" },
	},
	shift: null,
	edition: {
		year: 2027,
		startsAt: "2027-08-12T12:00:00.000Z",
		endsAt: "2027-08-15T10:00:00.000Z",
	},
};
const FOR_NORA: AccountTicket = {
	...OWN,
	id: "ticket-nora",
	code: "NORA00000001",
	own: false,
	holder: { firstName: "Nora", lastName: "Neu", email: "nora@example.com" },
};

const NORA_MOVED: AccountTicket = {
	...FOR_NORA,
	code: "NORA00000002",
	holder: { ...FOR_NORA.holder, email: "neu@example.com" },
};
const ANNA: Account = { ...VERA, id: "anna", email: "anna@example.com" };
const ANNAS: AccountTicket = {
	...OWN,
	id: "ticket-anna",
	code: "ANNA00000001",
	holder: { firstName: "Anna", lastName: "Andere", email: ANNA.email },
};

/** Who the browser is signed in as, and what the API lists for them. */
let session: Account | null = VERA;
const whoami = () => (session ? ok(session) : refused(401, "UNAUTHENTICATED"));
/** `request` is only there when the lists ask. */
let signedIn: (request?: unknown) => unknown = whoami;
let list: () => unknown = () => ok([OWN, FOR_NORA]);
/** What the API says about a ticket's link. */
let linked: () => unknown = lost;

const text = () => document.body.textContent ?? "";
const qrCodes = () => screen.queryAllByRole("img");
const card = ({ product, holder }: AccountTicket) =>
	screen.getByRole("article", {
		name: `${product.name.de}, ${holder.firstName} ${holder.lastName}`,
	});
const buttonIn = (ticket: AccountTicket, name: string) =>
	within(card(ticket)).queryByRole("button", { name });

async function clickIn(ticket: AccountTicket, name: string) {
	fireEvent.click(within(card(ticket)).getByRole("button", { name }));
	await pass();
}

async function comeBack() {
	focusManager.setFocused(false);
	await pass();
	focusManager.setFocused(true);
	await pass();
}

const openPage = () => open(<AccountTicketsPage />);

/** Sends another address, after which the list is `next`. */
async function passOn(
	ticket: AccountTicket,
	email: string,
	next: () => unknown,
	answer: () => unknown = () => ok(undefined, 204),
) {
	await clickIn(ticket, m.ticket_change());
	type(m.field_email(), email);
	PUT.mockImplementation(async () => {
		list = next;
		return answer();
	});
	await click(m.ticket_change_submit_email());
}

beforeEach(() => {
	overwriteGetLocale(() => "de");
	vi.useFakeTimers({ now: NOW });
	session = VERA;
	signedIn = whoami;
	linked = lost;
	list = () => ok([OWN, FOR_NORA]);
	GET.mockReset().mockImplementation(async (path: string, request) => {
		if (path === "/account") return signedIn(request);
		if (path === "/ticket/manage") return linked();
		if (path !== "/account/ticket") throw new Error(`unexpected GET ${path}`);
		return session ? list() : refused(401, "UNAUTHENTICATED");
	});
	PUT.mockReset().mockResolvedValue(ok(undefined, 204));
});
afterEach(() => {
	cleanup();
	focusManager.setFocused(undefined);
	vi.useRealTimers();
});

describe("the account's tickets", () => {
	it("tells own ones from those for others, and shows a holder's address", async () => {
		await openPage();

		const sections = screen
			.getAllByRole("heading", { level: 2 })
			.map((heading) => [
				heading.textContent,
				within(heading.parentElement as HTMLElement)
					.getAllByRole("article")
					.map((article) => article.getAttribute("aria-label")),
			]);
		expect(sections).toEqual([
			[m.account_tickets_own(), ["Festivalticket, Vera Visitor"]],
			[m.account_tickets_others(), ["Festivalticket, Nora Neu"]],
		]);
		expect(card(FOR_NORA).textContent).toContain("nora@example.com");
		expect(qrCodes()).toEqual([]);
	});

	it("shows one QR code at a time", async () => {
		await openPage();
		await clickIn(OWN, m.account_ticket_show());
		await clickIn(FOR_NORA, m.account_ticket_show());

		expect(qrCodes().map((code) => code.getAttribute("aria-label"))).toEqual([
			m.ticket_qr_label({ code: FOR_NORA.code }),
		]);
		await clickIn(FOR_NORA, m.account_ticket_hide());
		expect(qrCodes()).toEqual([]);
	});

	it("takes the QR code away once the ticket is cancelled", async () => {
		await openPage();
		await clickIn(OWN, m.account_ticket_show());
		list = () => ok([{ ...OWN, status: "cancelled" }]);
		await comeBack();

		expect(qrCodes()).toEqual([]);
		expect(card(OWN).textContent).toContain(m.ticket_cancelled_text());
		expect(buttonIn(OWN, m.ticket_change())).toBeNull();
	});

	it("says so when there's none, and when a holder's account is gone", async () => {
		list = () => ok([]);
		await openPage();
		expect(text()).toContain(m.account_tickets_empty());

		list = () =>
			ok([{ ...FOR_NORA, holder: { ...FOR_NORA.holder, email: null } }]);
		await comeBack();
		expect(card(FOR_NORA).textContent).toContain(m.account_ticket_no_email());
	});

	it("says why it can't list them, and tries again", async () => {
		list = lost;
		await openPage();
		expect(screen.getByRole("alert").textContent).toBe(m.error_network());

		list = () => ok([OWN]);
		await click(m.ticket_retry());
		expect(card(OWN)).toBeDefined();
	});

	it("keeps them when asking again fails, and says so", async () => {
		await openPage();
		list = lost;
		await comeBack();

		expect(card(OWN)).toBeDefined();
		expect(text()).toContain(m.ticket_error_stale());
	});
});

describe("changing a holder in the account", () => {
	it.each([
		"nora@example.com",
		" NORA@Example.com ",
	])("sends no address that is the same: %s", async (email) => {
		await openPage();
		await clickIn(FOR_NORA, m.ticket_change());
		expect(field(m.field_email()).value).toBe("nora@example.com");
		type(m.field_first_name(), "Leonora");
		type(m.field_email(), email);
		expect(text()).not.toContain(m.ticket_change_warning_buyer());
		await click(m.ticket_change_submit());

		expect(PUT).toHaveBeenCalledExactlyOnceWith("/ticket/{id}/holder", {
			params: { path: { id: FOR_NORA.id } },
			body: { firstName: "Leonora", lastName: "Neu" },
			signal: expect.any(AbortSignal),
		});
		expect(text()).toContain(m.ticket_change_done_name());
	});

	it("marks the new QR code of a ticket the buyer has sent elsewhere", async () => {
		await openPage();
		await clickIn(FOR_NORA, m.account_ticket_show());
		await passOn(FOR_NORA, "neu@example.com", () => ok([OWN, NORA_MOVED]));

		expect(PUT).toHaveBeenCalledExactlyOnceWith("/ticket/{id}/holder", {
			params: { path: { id: FOR_NORA.id } },
			body: { firstName: "Nora", lastName: "Neu", email: "neu@example.com" },
			signal: expect.any(AbortSignal),
		});
		expect(text()).toContain(
			m.ticket_change_done_new_code({ email: "neu@example.com" }),
		);
		expect(card(NORA_MOVED).textContent).toContain(m.account_ticket_new_code());
		expect(card(OWN).textContent).not.toContain(m.account_ticket_new_code());
		expect(qrCodes().map((code) => code.getAttribute("aria-label"))).toEqual([
			m.ticket_qr_label({ code: "NORA00000002" }),
		]);
	});

	it.each<[string, AccountTicket]>([
		[
			"passed on again",
			{
				...NORA_MOVED,
				code: "NORA00000003",
				holder: { ...FOR_NORA.holder, email: "third@example.com" },
			},
		],
		["cancelled", { ...NORA_MOVED, status: "cancelled" }],
	])("says nothing about a change any more once the ticket was %s", async (_, now) => {
		await openPage();
		await passOn(FOR_NORA, "neu@example.com", () => ok([NORA_MOVED]));
		list = () => ok([now]);
		await comeBack();

		expect(text()).not.toContain(
			m.ticket_change_done_new_code({ email: "neu@example.com" }),
		);
		expect(text()).not.toContain(
			m.ticket_change_done_same({ email: "neu@example.com" }),
		);
		if (now.status === "cancelled") {
			expect(text()).not.toContain(m.account_ticket_new_code());
		}
	});

	it.each([
		["has another holder", [NORA_MOVED]],
		["is no longer in the account", [OWN]],
	])("says nothing about a name any more once the ticket %s", async (_, now) => {
		await openPage();
		await clickIn(FOR_NORA, m.ticket_change());
		await click(m.ticket_change_submit());
		expect(text()).toContain(m.ticket_change_done_name());
		list = () => ok(now);
		await comeBack();

		expect(text()).not.toContain(m.ticket_change_done_name());
	});

	it.each([
		["went to somebody else", NORA_MOVED],
		[
			"belongs to an account that changed its address",
			{ ...FOR_NORA, holder: NORA_MOVED.holder },
		],
		["is gone", OWN],
	])("puts no name on a ticket that meanwhile %s", async (_, now) => {
		await openPage();
		await clickIn(FOR_NORA, m.ticket_change());
		type(m.field_first_name(), "Leonora");
		list = () => ok([now]);
		await click(m.ticket_change_submit());

		expect(PUT).not.toHaveBeenCalled();
		expect(screen.getByRole("dialog").textContent).toContain(
			m.ticket_change_refused_changed(),
		);
		await click(m.admin_cancel());
		expect(screen.getAllByRole("article")).toEqual([card(now)]);
		expect(text()).not.toContain(m.ticket_change_done_name());
	});

	it("sends nothing if it can't see first how the ticket is now", async () => {
		await openPage();
		list = lost;
		await passOn(OWN, "neu@example.com", lost);

		expect(PUT).not.toHaveBeenCalled();
		expect(screen.getByRole("dialog").textContent).toContain(
			m.ticket_change_refused_unchecked(),
		);
		expect(field(m.field_email()).value).toBe("neu@example.com");
	});

	it("doesn't keep a link's ticket that was still loading when the change was made", async () => {
		const { queryClient } = await openPage();
		let answer = (_: unknown) => {};
		linked = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		void queryClient.prefetchQuery(managedTicketQueryOptions("its-link"));
		await passOn(OWN, "neu@example.com", () => ok([FOR_NORA]));
		answer(ok(OWN));
		await pass();

		expect(
			queryClient.getQueryData(ticketKeys.managed("its-link")),
		).toBeUndefined();
	});

	it("warns a buyer that the QR code changes, and a holder that nobody is told", async () => {
		await openPage();
		await clickIn(FOR_NORA, m.ticket_change());
		type(m.field_email(), "neu@example.com");
		expect(text()).toContain(m.ticket_change_warning_buyer());
		await click(m.admin_cancel());

		await clickIn(OWN, m.ticket_change());
		type(m.field_email(), "neu@example.com");
		expect(text()).toContain(m.ticket_change_warning());
		expect(PUT).not.toHaveBeenCalled();
	});

	it("says that a ticket a holder has passed on is no longer theirs", async () => {
		const { queryClient } = await openPage();
		queryClient.setQueryData(ticketKeys.managed("its-link"), OWN);
		queryClient.setQueryData(orderKeys.ofAccount(VERA.id), []);
		await passOn(OWN, "neu@example.com", () => ok([FOR_NORA]));

		expect(text()).toContain(
			m.ticket_change_done_gone({ email: "neu@example.com" }),
		);
		expect(
			JSON.stringify(queryClient.getQueriesData({ queryKey: ["ticket"] })),
		).not.toContain(OWN.code);
		// An order lists the holders, too
		expect(queryClient.getQueryData(orderKeys.ofAccount(VERA.id))).toBe(
			undefined,
		);
	});

	it.each([
		[
			"gone from the account",
			() => ok([FOR_NORA]),
			() => m.ticket_change_likely_gone({ email: "neu@example.com" }),
		],
		["as before", () => ok([OWN, FOR_NORA]), () => m.ticket_change_not_made()],
		[
			"with the new address",
			() =>
				ok([
					{
						...OWN,
						code: "NEW000000001",
						holder: { ...OWN.holder, email: "NEU@example.com" },
					},
				]),
			() => m.ticket_change_done_new_code({ email: "neu@example.com" }),
		],
		["not to be had", lost, () => m.ticket_change_no_answer()],
	])("goes by the list if no answer comes, and sends nothing again: %s", async (_, next, message) => {
		await openPage();
		await clickIn(OWN, m.account_ticket_show());
		await passOn(OWN, "neu@example.com", next, lost);

		expect(text()).toContain(message());
		expect(PUT).toHaveBeenCalledOnce();
		// The old one only if the list has said since that it's valid
		if (next === lost) expect(qrCodes()).toEqual([]);
	});

	it.each([
		["cancelled", 409, "CONFLICT", m.ticket_change_refused_cancelled],
		["a mail", 409, "MAIL_UNDER_WAY", m.ticket_change_refused_mail],
		["the limit", 429, "TOO_MANY_REQUESTS", m.ticket_change_refused_limit],
	])("says why nothing was changed, and sends nothing again: %s", async (_, status, code, message) => {
		await openPage();
		await passOn(
			OWN,
			"neu@example.com",
			() => ok([OWN]),
			() => refused(status, code),
		);

		expect(screen.getByRole("dialog").textContent).toContain(message());
		expect(field(m.field_email()).value).toBe("neu@example.com");
		expect(PUT).toHaveBeenCalledOnce();
	});

	it("says how long the limit lasts, and marks a field the API refused", async () => {
		await openPage();
		await passOn(
			OWN,
			"neu@example.com",
			() => ok([OWN]),
			() => ({
				error: { errorCode: "TOO_MANY_REQUESTS" },
				response: new Response(null, {
					status: 429,
					headers: { "Retry-After": "1200" },
				}),
			}),
		);
		expect(text()).toContain(
			m.ticket_change_refused_limit_wait({ minutes: 20 }),
		);

		PUT.mockResolvedValue(refused(400, "VALIDATION_FAILED", ["email"]));
		await click(m.ticket_change_submit_email());
		expect(field(m.field_email()).getAttribute("aria-invalid")).toBe("true");
	});

	it("shows nothing any more if the session ended before the change", async () => {
		const { queryClient } = await openPage();
		await passOn(
			OWN,
			"neu@example.com",
			() => refused(401, "UNAUTHENTICATED"),
			() => refused(401, "UNAUTHENTICATED"),
		);

		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.queryByRole("article")).toBeNull();
		expect(queryClient.getQueryData(accountKeys.session)).toBeNull();
	});

	it("says why it was refused, and lists what there is now", async () => {
		await openPage();
		await passOn(
			OWN,
			"neu@example.com",
			() => ok([FOR_NORA]),
			() => refused(404, "NOT_FOUND"),
		);
		expect(screen.getByRole("dialog").textContent).toContain(
			m.ticket_change_refused_gone(),
		);

		await click(m.admin_cancel());
		expect(screen.getAllByRole("article")).toEqual([card(FOR_NORA)]);
	});

	it("keeps the dialog for the change under way", async () => {
		await openPage();
		await clickIn(OWN, m.ticket_change());
		PUT.mockReturnValue(new Promise(() => {}));
		await click(m.ticket_change_submit());
		fireEvent.click(button(m.ticket_change_submit()));
		await pass();

		expect(PUT).toHaveBeenCalledOnce();
		expect(screen.getByRole("dialog")).toBeDefined();
	});
});

describe("when another tab signs in or out", () => {
	it("shows the tickets of whoever is signed in now, and nothing of the one before", async () => {
		const { queryClient } = await openPage();
		await clickIn(OWN, m.account_ticket_show());
		queryClient.setQueryData(orderKeys.ofAccount(VERA.id), ["Vera's"]);
		session = ANNA;
		list = () => ok([ANNAS]);
		await comeBack();

		expect(screen.getAllByRole("article")).toEqual([card(ANNAS)]);
		expect(qrCodes()).toEqual([]);
		expect(queryClient.getQueryData(accountKeys.session)).toEqual(ANNA);
		expect(JSON.stringify(queryClient.getQueriesData({}))).not.toMatch(
			/vera@|VERA0|Vera's/,
		);
	});

	it("keeps nothing of the one before, even if the session itself answers first", async () => {
		const { queryClient } = await openPage();
		queryClient.setQueryData(orderKeys.ofAccount(VERA.id), ["Vera's"]);
		session = ANNA;
		list = () => ok([ANNAS]);
		signedIn = async (request) => {
			if (request) await new Promise((resolve) => setTimeout(resolve, 100));
			return whoami();
		};
		await pass(2 * 60_000);
		await comeBack();
		await pass(500);

		expect(screen.getAllByRole("article")).toEqual([card(ANNAS)]);
		expect(JSON.stringify(queryClient.getQueriesData({}))).not.toMatch(
			/vera@|VERA0|Vera's/,
		);
	});

	it("never takes their tickets for those of the one before", async () => {
		const { queryClient } = await openPage();
		session = ANNA;
		list = () => ok([ANNAS]);
		await comeBack();

		expect(
			queryClient.getQueryData(ticketKeys.ofAccount(VERA.id)),
		).toBeUndefined();
	});

	it.each([
		["fails", lost],
		["hangs", () => new Promise(() => {})],
	])("sees who is signed in even if the list %s", async (_, answer) => {
		const { queryClient } = await openPage();
		session = ANNA;
		list = answer;
		await comeBack();

		expect(queryClient.getQueryData(accountKeys.session)).toEqual(ANNA);
		expect(screen.queryByRole("article")).toBeNull();
	});

	it("doesn't sign this tab in again after it has signed out", async () => {
		const { queryClient } = await openPage();
		let answer = (_: unknown) => {};
		signedIn = () =>
			new Promise((resolve) => {
				answer = resolve;
			});
		await comeBack();
		forgetAccount(queryClient);
		answer(ok(ANNA));
		await pass();

		expect(queryClient.getQueryData(accountKeys.session)).toBeNull();
	});

	it("changes nothing for the one before, and takes their dialog away", async () => {
		await openPage();
		await clickIn(OWN, m.ticket_change());
		session = ANNA;
		list = () => ok([ANNAS]);
		await click(m.ticket_change_submit());

		expect(PUT).not.toHaveBeenCalled();
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.getAllByRole("article")).toEqual([card(ANNAS)]);
	});

	it("says nothing of the one before's change that was still under way", async () => {
		await openPage();
		let answer = (_: unknown) => {};
		await passOn(
			OWN,
			"neu@example.com",
			() => ok([ANNAS]),
			() =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		);
		session = ANNA;
		await comeBack();
		answer(ok(undefined, 204));
		await pass();

		expect(screen.getAllByRole("article")).toEqual([card(ANNAS)]);
		expect(text()).not.toContain("neu@example.com");
	});

	it("shows nothing once nobody is signed in", async () => {
		const { queryClient } = await openPage();
		await clickIn(OWN, m.account_ticket_show());
		session = null;
		await comeBack();

		expect(qrCodes()).toEqual([]);
		expect(screen.queryByRole("article")).toBeNull();
		expect(queryClient.getQueryData(accountKeys.session)).toBeNull();
		expect(
			queryClient.getQueriesData({ queryKey: ticketKeys.ofAccounts }),
		).toEqual([]);
	});

	it("forgets tickets and orders on signing out here", async () => {
		const { queryClient } = await openPage();
		queryClient.setQueryData(orderKeys.ofAccount(VERA.id), []);
		forgetAccount(queryClient);
		await pass();

		expect(screen.queryByRole("article")).toBeNull();
		expect(queryClient.getQueriesData({})).toEqual([[["account"], null]]);
	});
});
