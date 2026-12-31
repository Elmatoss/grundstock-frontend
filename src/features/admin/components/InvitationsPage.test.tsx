import { onlineManager } from "@tanstack/react-query";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountKeys } from "#/features/account/api/account";
import { shopKeys } from "#/features/shop/api/shop";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { editionKeys } from "../api/editions";
import type { Invitation } from "../api/invitations";
import { orderKeys } from "../api/orders";
import { userKeys } from "../api/users";
import {
	ARTIST_TICKET,
	answerGet,
	button,
	COOKING_DAY,
	click,
	EDITION,
	EVENING,
	FESTIVAL_TICKET,
	field,
	goTo,
	HALF_PRICE_TICKET,
	INVITATION,
	lost,
	marked,
	NOW,
	ok,
	open,
	PAST_EDITION,
	pass,
	refused,
	resetSays,
	SHUTTLE,
	says,
	type,
} from "../testing";
import { InvitationsPage } from "./InvitationsPage";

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
	says.products = [FESTIVAL_TICKET, SHUTTLE, ARTIST_TICKET, HALF_PRICE_TICKET];
	says.shifts = [EVENING, COOKING_DAY];
	goTo({});
	GET.mockReset().mockImplementation(answerGet);
	POST.mockReset();
});
afterEach(() => {
	cleanup();
	onlineManager.setOnline(true);
	vi.useRealTimers();
});

const EXPIRED: Invitation = {
	...INVITATION,
	id: "bbbbbbbb-bbbb-4bbb-8bbb-222222222222",
	state: "expired",
	expiresAt: "2027-01-25T12:00:00.000Z",
};
const GUEST: Invitation = {
	...INVITATION,
	id: "bbbbbbbb-bbbb-4bbb-8bbb-333333333333",
	invitee: {
		userId: "77777777-7777-4777-8777-333333333333",
		firstName: "DJ",
		lastName: "Gast",
		email: "gast@example.com",
	},
	product: { id: ARTIST_TICKET.id, name: ARTIST_TICKET.name },
	shift: null,
	note: null,
};
const NAME = "Mara Mittel";
const RESEND = m.admin_invitation_resend_item({ name: NAME });
const REVOKE = m.admin_invitation_revoke_item({ name: NAME });

const alertText = () => screen.getByRole("alert").textContent;
const dialog = () => screen.queryByRole("dialog");
const submit = (name: string) =>
	fireEvent.click(within(screen.getByRole("dialog")).getByText(name));
const posted = () => POST.mock.calls.map(([path]) => path);
const bodyOf = (call = 0) => POST.mock.calls[call]?.[1].body;
const listsAsked = () =>
	GET.mock.calls.filter(([path]) => path === "/edition/{id}/invitation").length;

/** The cells' text of the table's rows, without its head. Intl's spaces don't break. */
function rows() {
	return within(screen.getByRole("table"))
		.getAllByRole("row")
		.slice(1)
		.map((row) =>
			[...row.children].map((cell) =>
				cell.textContent?.replaceAll(/[\u00a0\u202f]/g, " "),
			),
		);
}

describe("the invitations", () => {
	it("are listed with what they're for, their state and the orga's note", async () => {
		says.invitations = [
			INVITATION,
			{ ...GUEST, state: "used" },
			{ ...EXPIRED, state: "revoked", note: null },
		];
		await open(<InvitationsPage />);
		expect(rows()).toEqual([
			[
				"Mara Mittelmara@example.com",
				"Mittelgschaftler-TicketKochen, Fr., 13.08., 08:00–16:00",
				"offenbis 01.03.2027, 13:00Eingeladen am 20.01.2027, 10:00",
				"Küche seit 2019",
				"Noch einmal sendenWiderrufen",
			],
			[
				"DJ Gastgast@example.com",
				"Künstlerticketkeine Schicht",
				"eingelöstEingeladen am 20.01.2027, 10:00",
				"",
				"",
			],
			[
				"Mara Mittelmara@example.com",
				"Mittelgschaftler-TicketKochen, Fr., 13.08., 08:00–16:00",
				"widerrufenEingeladen am 20.01.2027, 10:00",
				"",
				"",
			],
		]);
	});

	it("say until when a transfer is due, and that an expired one still holds its place", async () => {
		says.invitations = [
			{ ...INVITATION, transferDueDate: "2027-02-15" },
			{ ...EXPIRED, transferDueDate: "2027-02-15" },
			{ ...EXPIRED, id: GUEST.id },
		];
		await open(<InvitationsPage />);
		const states = rows().map((cells) => cells[2]);
		expect(states[0]).toMatch(/^offenbis .*Überweisung bis 15\. Februar 2027/);
		expect(states[0]).not.toContain(m.admin_invitation_holds_place());
		expect(states[1]).toMatch(
			/^abgelaufenseit 25\.01\.2027, 13:00Überweisung bis 15\. Februar 2027/,
		);
		expect(states[1]).toContain(m.admin_invitation_holds_place());
		expect(states[2]).not.toContain(m.admin_invitation_holds_place());
	});

	it("can't be sent again to a deleted account, but revoked for their place", async () => {
		says.invitations = [
			{ ...INVITATION, invitee: { ...INVITATION.invitee, email: null } },
		];
		await open(<InvitationsPage />);
		expect(rows()[0]?.[0]).toBe("Mara MittelKonto gelöscht");
		expect(screen.queryByRole("button", { name: RESEND })).toBeNull();
		expect(button(REVOKE)).toBeTruthy();
	});

	it("are there in English", async () => {
		overwriteGetLocale(() => "en");
		await open(<InvitationsPage />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			"Invitations",
		);
		expect(rows()[0]?.slice(1, 3)).toEqual([
			"Mittelgschaftler ticketCooking, Fri 13/08, 08:00–16:00",
			"openuntil 1 Mar 2027, 13:00Invited on 20 Jan 2027, 10:00",
		]);
	});

	it("mark the one that the address points to", async () => {
		says.invitations = [GUEST, INVITATION];
		goTo({ year: EDITION.year, invitation: INVITATION.id });
		await open(<InvitationsPage />);
		const current = document.querySelectorAll("tr[aria-current=true]");
		expect([...current].map(({ id }) => id)).toEqual([INVITATION.id]);
	});

	it("are those of the year in the address", async () => {
		goTo({ year: PAST_EDITION.year });
		await open(<InvitationsPage />);
		expect(rows()).toEqual([[m.admin_invitations_empty()]]);
	});

	it("say when they couldn't be loaded again", async () => {
		const { queryClient } = await open(<InvitationsPage />);
		says.invitations = null;
		void queryClient.invalidateQueries({
			queryKey: editionKeys.invitations(EDITION.id),
		});
		await pass();
		expect(alertText()).toBe(m.admin_stale());
		expect(rows()).toHaveLength(1);
	});
});

const shiftOptions = () =>
	[...field(m.admin_product_shift()).querySelectorAll("option")].map(
		({ textContent, disabled }) => `${textContent}${disabled ? " -" : ""}`,
	);

/** The form for Mara's invitation, typed with spaces around. */
async function openInvite() {
	const view = await open(<InvitationsPage />);
	await click(m.admin_invite());
	fill();
	return view;
}
function fill() {
	type(m.admin_product(), HALF_PRICE_TICKET.id);
	type(m.admin_product_shift(), COOKING_DAY.id);
	type(m.field_first_name(), " Mara ");
	type(m.field_last_name(), "Mittel ");
	type(m.field_email(), "Mara@example.com");
	type(m.admin_invite_expiry(), "2027-03-01T13:00");
	type(m.admin_invitation_note(), " Küche seit 2019 ");
}
const BODY = {
	email: "Mara@example.com",
	firstName: "Mara",
	lastName: "Mittel",
	locale: "de",
	productId: HALF_PRICE_TICKET.id,
	shiftId: COOKING_DAY.id,
	expiresAt: "2027-03-01T12:00:00.000Z",
	note: "Küche seit 2019",
};

describe("inviting", () => {
	beforeEach(() => {
		says.invitations = [];
	});

	it("offers the hidden products only", async () => {
		await open(<InvitationsPage />);
		await click(m.admin_invite());
		expect(
			[...field(m.admin_product()).querySelectorAll("option")].map(
				({ textContent }) => textContent,
			),
		).toEqual([
			m.admin_invite_choose(),
			"Künstlerticket",
			"Mittelgschaftler-Ticket",
		]);
	});

	it("isn't possible without one, and leads to the products", async () => {
		says.products = [FESTIVAL_TICKET];
		await open(<InvitationsPage />);
		expect(screen.queryByRole("button", { name: m.admin_invite() })).toBeNull();
		expect(
			screen
				.getByRole("link", { name: m.admin_invitations_products_link() })
				.getAttribute("href"),
		).toBe('/admin/produkte?{"year":2027}');
	});

	it("offers only shifts of the product's requirement that are still to come", async () => {
		says.shifts = [
			EVENING,
			COOKING_DAY,
			{ ...COOKING_DAY, id: GUEST.id, taken: 3 },
			{
				...COOKING_DAY,
				id: EXPIRED.id,
				startsAt: "2027-02-01T11:00:00.000Z",
			},
		];
		await open(<InvitationsPage />);
		await click(m.admin_invite());
		type(m.admin_product(), ARTIST_TICKET.id);
		expect(screen.queryByLabelText(m.admin_product_shift())).toBeNull();
		type(m.admin_product(), HALF_PRICE_TICKET.id);
		expect(shiftOptions()).toEqual([
			m.admin_invite_choose(),
			"Fr., 13.08., 08:00–16:00 (2 frei)",
			"Fr., 13.08., 08:00–16:00 (voll) -",
		]);
		expect(document.querySelector("optgroup")?.label).toBe("Küche: Kochen");
	});

	it("says when no shift fits", async () => {
		says.shifts = [EVENING];
		await open(<InvitationsPage />);
		await click(m.admin_invite());
		type(m.admin_product(), HALF_PRICE_TICKET.id);
		expect(screen.getByText(m.admin_invite_shift_none())).toBeTruthy();
	});

	it("asks for the list first, sends once and shows whom the link goes to", async () => {
		const { queryClient } = await openInvite();
		const stale = [
			shopKeys.all,
			userKeys.all,
			orderKeys.all,
			editionKeys.shifts(EDITION.id),
			editionKeys.products(EDITION.id),
			editionKeys.sales(EDITION.id),
		].map((key) => [...key, "watched"]);
		for (const key of stale) queryClient.setQueryData(key, true);
		const before = listsAsked();
		POST.mockImplementation(async () => {
			expect(listsAsked()).toBe(before + 1);
			says.invitations = [INVITATION];
			return ok(INVITATION, 201);
		});
		submit(m.admin_invite_submit());
		submit(m.admin_invite_submit());
		await pass();
		expect(posted()).toEqual(["/invitation"]);
		expect(bodyOf()).toEqual(BODY);
		expect(dialog()).toBeNull();
		expect(screen.getByRole("status").textContent).toBe(
			m.admin_invite_done({ email: "mara@example.com" }),
		);
		expect(rows()).toHaveLength(1);
		for (const key of stale) {
			expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
		}
	});

	it("sends no shift for a product without one, and no note if there's none", async () => {
		await openInvite();
		type(m.admin_product(), ARTIST_TICKET.id);
		type(m.admin_invitation_note(), "  ");
		type(m.account_data_locale(), "en");
		POST.mockResolvedValue(ok(GUEST, 201));
		submit(m.admin_invite_submit());
		await pass();
		expect(bodyOf()).toEqual({
			...BODY,
			locale: "en",
			productId: ARTIST_TICKET.id,
			shiftId: null,
			note: null,
		});
	});

	it("doesn't send a time after the shift's start, or one that doesn't exist", async () => {
		await openInvite();
		const latest = m.admin_invite_expiry_refused({ date: "13.08.2027, 08:00" });
		type(m.admin_invite_expiry(), "2027-08-13T08:01");
		submit(m.admin_invite_submit());
		await pass();
		expect(marked()).toEqual([m.admin_invite_expiry()]);
		expect(screen.getByText(latest)).toBeTruthy();
		type(m.admin_invite_expiry(), "2027-03-28T02:30");
		expect(screen.getByText(m.admin_time_skipped())).toBeTruthy();
		// Without a shift, the festival's end counts
		type(m.admin_product(), ARTIST_TICKET.id);
		type(m.admin_invite_expiry(), "2027-08-15T18:01");
		expect(marked()).toEqual([m.admin_invite_expiry()]);
		expect(POST).not.toHaveBeenCalled();
		type(m.admin_invite_expiry(), "2027-08-15T18:00");
		expect(marked()).toEqual([]);
	});

	it("keeps what was typed when the shift has filled up", async () => {
		await openInvite();
		POST.mockImplementation(async () => {
			says.shifts = [EVENING, { ...COOKING_DAY, taken: 3 }];
			return refused(409, "SOLD_OUT", ["shiftId"]);
		});
		submit(m.admin_invite_submit());
		await pass();
		expect(alertText()).toBe(m.admin_invite_sold_out());
		expect(marked()).toEqual([m.admin_product_shift()]);
		expect(shiftOptions()).toEqual(["Fr., 13.08., 08:00–16:00 (voll) -"]);
		expect(field(m.field_email()).value).toBe("Mara@example.com");
	});

	it("no longer calls the shift full once another one is picked", async () => {
		says.shifts = [COOKING_DAY, { ...COOKING_DAY, id: EVENING.id }];
		await openInvite();
		POST.mockResolvedValue(refused(409, "SOLD_OUT", ["shiftId"]));
		submit(m.admin_invite_submit());
		await pass();
		expect(marked()).toEqual([m.admin_product_shift()]);
		type(m.admin_product_shift(), EVENING.id);
		await pass();
		expect(marked()).toEqual([]);
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("keeps saying that nobody knows whether it arrived while the form is changed", async () => {
		await openInvite();
		POST.mockImplementation(lost);
		submit(m.admin_invite_submit());
		await pass();
		type(m.admin_invite_expiry(), "2027-03-02T13:00");
		await pass();
		expect(alertText()).toBe(m.admin_outcome_unknown());
	});

	it.each([
		["productId", () => m.admin_product()],
		["shiftId", () => m.admin_product_shift()],
		["expiresAt", () => m.admin_invite_expiry()],
		["email", () => m.field_email()],
	])("marks a refused %s", async (path, label) => {
		await openInvite();
		POST.mockResolvedValue(refused(400, "VALIDATION_FAILED", [path]));
		submit(m.admin_invite_submit());
		await pass();
		expect(marked()).toEqual([label()]);
	});

	it("doesn't invite the same person twice to the same ticket and shift", async () => {
		await openInvite();
		// Another admin was faster
		says.invitations = [INVITATION];
		submit(m.admin_invite_submit());
		await pass();
		expect(alertText()).toBe(m.admin_invite_exists());
		expect(POST).not.toHaveBeenCalled();
		expect(document.querySelectorAll("tr[id]")).toHaveLength(1);
	});

	it.each([
		[
			"another first name",
			{ invitee: { ...INVITATION.invitee, firstName: "Max" } },
		],
		[
			"another last name",
			{ invitee: { ...INVITATION.invitee, lastName: "Moll" } },
		],
		["another shift", { shift: null }],
		["another product", { product: GUEST.product }],
	])("does for %s", async (_what, differs) => {
		says.invitations = [{ ...INVITATION, ...differs }];
		await openInvite();
		POST.mockResolvedValue(ok(INVITATION, 201));
		submit(m.admin_invite_submit());
		await pass();
		expect(posted()).toEqual(["/invitation"]);
	});

	it.each([
		"used",
		"revoked",
		"expired",
	] as const)("does once the first one is %s", async (state) => {
		says.invitations = [{ ...INVITATION, state }];
		await openInvite();
		POST.mockResolvedValue(ok({ ...INVITATION, id: GUEST.id }, 201));
		submit(m.admin_invite_submit());
		await pass();
		expect(posted()).toEqual(["/invitation"]);
	});

	it.each([
		"open",
		"used",
	] as const)("doesn't send again when the lost one arrived and is %s by now", async (state) => {
		await openInvite();
		POST.mockImplementation(() => {
			says.invitations = [{ ...INVITATION, state }];
			return lost();
		});
		submit(m.admin_invite_submit());
		await pass();
		expect(alertText()).toBe(m.admin_outcome_unknown());
		submit(m.admin_invite_submit());
		await pass();
		expect(POST).toHaveBeenCalledTimes(1);
		expect(alertText()).toBe(m.admin_invite_exists());
	});

	it("sends nothing when the list doesn't load", async () => {
		await openInvite();
		says.invitations = null;
		submit(m.admin_invite_submit());
		await pass();
		expect(POST).not.toHaveBeenCalled();
		expect(
			within(screen.getByRole("dialog")).getByRole("alert"),
		).toHaveProperty("textContent", m.admin_refused_list_unknown());
	});

	it("keeps the form when the account may only read, and asks who that is", async () => {
		const { queryClient } = await openInvite();
		queryClient.setQueryData(accountKeys.session, { role: "admin" });
		POST.mockResolvedValue(refused(403, "FORBIDDEN"));
		submit(m.admin_invite_submit());
		await pass();
		expect(alertText()).toBe(m.error_forbidden());
		expect(field(m.field_email()).value).toBe("Mara@example.com");
		expect(queryClient.getQueryState(accountKeys.session)?.isInvalidated).toBe(
			true,
		);
	});

	it("leaves no address behind, nor offers any", async () => {
		const { queryClient } = await openInvite();
		for (const label of [
			m.field_first_name(),
			m.field_last_name(),
			m.field_email(),
		]) {
			expect(field(label).autocomplete).toBe("off");
		}
		POST.mockResolvedValue(ok(INVITATION, 201));
		submit(m.admin_invite_submit());
		await pass();
		cleanup();
		await pass();
		expect(queryClient.getMutationCache().getAll()).toEqual([]);
	});
});

describe("sending an invitation again", () => {
	const sendAgain = () => submit(m.admin_invitation_resend());

	it("keeps an open one's date unless there's a new one", async () => {
		await open(<InvitationsPage />);
		await click(RESEND);
		expect(field(m.admin_invite_expiry()).required).toBe(false);
		expect(
			screen.getByText(/^Leer heißt: weiter bis 01\.03\.2027, 13:00\./),
		).toBeTruthy();
		POST.mockResolvedValue(ok(INVITATION, 201));
		sendAgain();
		sendAgain();
		await pass();
		expect(posted()).toEqual(["/invitation/{id}/mail"]);
		expect(POST.mock.calls[0]?.[1].params.path.id).toBe(INVITATION.id);
		expect(bodyOf()).toEqual({ expiresAt: undefined });
		expect(dialog()).toBeNull();
		expect(rows()[0]?.[4]).toContain(
			m.admin_invitation_resend_done({ email: "mara@example.com" }),
		);

		await click(RESEND);
		type(m.admin_invite_expiry(), "2027-04-01T12:00");
		sendAgain();
		await pass();
		expect(bodyOf(1)).toEqual({ expiresAt: "2027-04-01T10:00:00.000Z" });
	});

	it("needs a new date once it's expired", async () => {
		says.invitations = [EXPIRED];
		await open(<InvitationsPage />);
		await click(RESEND);
		expect(field(m.admin_invite_expiry()).required).toBe(true);
		sendAgain();
		await pass();
		expect(POST).not.toHaveBeenCalled();
		type(m.admin_invite_expiry(), "2027-08-13T08:01");
		sendAgain();
		await pass();
		expect(marked()).toEqual([m.admin_invite_expiry()]);
		expect(POST).not.toHaveBeenCalled();
		type(m.admin_invite_expiry(), "2027-04-01T12:00");
		POST.mockResolvedValue(
			ok({ ...EXPIRED, state: "open", expiresAt: "2027-04-01T10:00:00.000Z" }),
		);
		sendAgain();
		await pass();
		expect(bodyOf()).toEqual({ expiresAt: "2027-04-01T10:00:00.000Z" });
	});

	it("asks for a date when it expired while the list was open", async () => {
		await open(<InvitationsPage />);
		await click(RESEND);
		POST.mockImplementation(async () => {
			says.invitations = [{ ...INVITATION, state: "expired" }];
			return refused(400, "VALIDATION_FAILED", ["expiresAt"]);
		});
		sendAgain();
		await pass();
		expect(marked()).toEqual([m.admin_invite_expiry()]);
		expect(field(m.admin_invite_expiry()).required).toBe(true);
		type(m.admin_invite_expiry(), "2027-04-01T12:00");
		await pass();
		expect(marked()).toEqual([]);
	});

	it.each([
		["SOLD_OUT", () => m.admin_invitation_resend_sold_out()],
		["CONFLICT", () => m.admin_invitation_resend_deleted()],
	])("says why it wasn't sent: %s", async (code, text) => {
		says.invitations = [EXPIRED];
		await open(<InvitationsPage />);
		await click(RESEND);
		type(m.admin_invite_expiry(), "2027-04-01T12:00");
		POST.mockResolvedValue(refused(409, code));
		sendAgain();
		await pass();
		expect(alertText()).toBe(text());
		expect(field(m.admin_invite_expiry()).value).toBe("2027-04-01T12:00");
	});

	it.each([
		["used", "eingelöst"],
		["revoked", "widerrufen"],
	] as const)("is over once the list shows that it's %s", async (state, label) => {
		await open(<InvitationsPage />);
		await click(RESEND);
		POST.mockImplementation(async () => {
			says.invitations = [{ ...INVITATION, state }];
			return refused(409, "INVITATION_TAKEN");
		});
		sendAgain();
		await pass();
		expect(dialog()).toBeNull();
		expect(alertText()).toBe(m.admin_invitation_closed({ state: label }));
	});

	it("says so in the dialog while the list doesn't load", async () => {
		await open(<InvitationsPage />);
		await click(RESEND);
		POST.mockImplementation(async () => {
			says.invitations = null;
			return refused(409, "INVITATION_TAKEN");
		});
		sendAgain();
		await pass();
		expect(
			within(screen.getByRole("dialog")).getByRole("alert"),
		).toHaveProperty("textContent", m.admin_invitation_resend_taken());
	});

	it("can be tried again when the answer got lost, but isn't by itself", async () => {
		await open(<InvitationsPage />);
		await click(RESEND);
		POST.mockImplementation(lost);
		sendAgain();
		await pass(60_000);
		expect(alertText()).toBe(m.admin_invitation_resend_no_answer());
		expect(POST).toHaveBeenCalledTimes(1);
		POST.mockResolvedValue(ok(INVITATION, 201));
		sendAgain();
		await pass();
		expect(dialog()).toBeNull();
	});
});

describe("revoking an invitation", () => {
	const revoke = () => submit(m.admin_invitation_revoke());
	const REVOKED: Invitation = {
		...INVITATION,
		state: "revoked",
		transferDueDate: null,
	};

	it("says that nobody gets a mail, and shows it as revoked", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		expect(dialog()?.textContent).toContain(
			m.admin_invitation_revoke_no_mail(),
		);
		POST.mockImplementation(async () => {
			says.invitations = [REVOKED];
			return ok(REVOKED, 201);
		});
		revoke();
		revoke();
		await pass();
		expect(posted()).toEqual(["/invitation/{id}/revocation"]);
		expect(POST.mock.calls[0]?.[1].params.path.id).toBe(INVITATION.id);
		expect(dialog()).toBeNull();
		expect(screen.queryByRole("alert")).toBeNull();
		expect(rows()[0]?.[2]).toMatch(/^widerrufen/);
		expect(rows()[0]?.[4]).toBe(m.admin_invitation_revoke_done());
	});

	it("says who gets a mail when an order waits for a transfer, also of an expired one", async () => {
		says.invitations = [{ ...EXPIRED, transferDueDate: "2027-02-15" }];
		await open(<InvitationsPage />);
		await click(REVOKE);
		expect(dialog()?.textContent).toContain(
			m.admin_invitation_revoke_mail({ email: "mara@example.com" }),
		);
	});

	it("goes by the order as it is once the dialog opens", async () => {
		await open(<InvitationsPage />);
		// The invitee has started a transfer meanwhile
		says.invitations = [{ ...INVITATION, transferDueDate: "2027-02-15" }];
		await click(REVOKE);
		expect(dialog()?.textContent).toContain(
			m.admin_invitation_revoke_mail({ email: "mara@example.com" }),
		);
	});

	it("doesn't show one invitation's refusal at another", async () => {
		says.invitations = [INVITATION, GUEST];
		await open(<InvitationsPage />);
		await click(REVOKE);
		POST.mockResolvedValue(refused(409, "PAYMENT_UNDER_WAY"));
		revoke();
		await pass();
		await click(m.order_cancel_keep());
		await click(m.admin_invitation_revoke_item({ name: "DJ Gast" }));
		expect(dialog()?.textContent).toContain("DJ Gast");
		expect(screen.queryByRole("alert")).toBeNull();

		await click(m.order_cancel_keep());
		await click(RESEND);
		POST.mockResolvedValue(refused(409, "CONFLICT"));
		submit(m.admin_invitation_resend());
		await pass();
		expect(alertText()).toBe(m.admin_invitation_resend_deleted());
		await click(m.admin_cancel());
		await click(m.admin_invitation_resend_item({ name: "DJ Gast" }));
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("stays when the dialog is closed", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		await click(m.order_cancel_keep());
		expect(dialog()).toBeNull();
		expect(POST).not.toHaveBeenCalled();
	});

	it("isn't while a payment is under way", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		POST.mockResolvedValue(refused(409, "PAYMENT_UNDER_WAY"));
		revoke();
		await pass();
		expect(alertText()).toBe(m.admin_invitation_revoke_under_way());
		expect(dialog()).toBeTruthy();
	});

	it("is over when the invitee was faster", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		POST.mockImplementation(async () => {
			says.invitations = [{ ...INVITATION, state: "used" }];
			return refused(409, "INVITATION_TAKEN");
		});
		revoke();
		await pass();
		expect(dialog()).toBeNull();
		expect(alertText()).toBe(m.admin_invitation_closed({ state: "eingelöst" }));
	});

	it.each([
		["Mollie doesn't answer", async () => refused(502, "BAD_GATEWAY")],
		["the answer gets lost", lost],
	])("can be tried again when %s", async (_what, answer) => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		POST.mockImplementation(answer);
		const before = listsAsked();
		revoke();
		await pass();
		expect(alertText()).toBe(m.admin_invitation_revoke_no_answer());
		expect(listsAsked()).toBe(before + 1);
		POST.mockResolvedValue(ok(REVOKED, 201));
		revoke();
		await pass();
		expect(dialog()).toBeNull();
	});

	it("shows that it worked although the answer got lost", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		POST.mockImplementation(() => {
			says.invitations = [REVOKED];
			return lost();
		});
		revoke();
		await pass();
		expect(dialog()).toBeNull();
		expect(alertText()).toBe(
			m.admin_invitation_closed({ state: "widerrufen" }),
		);
		expect(rows()[0]?.[2]).toMatch(/^widerrufen/);
	});

	it("isn't sent later by itself when the browser is offline", async () => {
		await open(<InvitationsPage />);
		await click(REVOKE);
		onlineManager.setOnline(false);
		POST.mockImplementation(lost);
		revoke();
		await pass();
		expect(POST).toHaveBeenCalledTimes(1);
		onlineManager.setOnline(true);
		await pass(60_000);
		expect(POST).toHaveBeenCalledTimes(1);
	});
});
