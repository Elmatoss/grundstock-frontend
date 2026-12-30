import {
	focusManager,
	onlineManager,
	type QueryClient,
} from "@tanstack/react-query";
import { act, cleanup, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { ticketKeys } from "../api/ticket";
import type { ManagedTicket } from "../types";
import { TicketByCode } from "./TicketByCode";
import { TicketCodeForm } from "./TicketCodeForm";

const { POST, PUT } = vi.hoisted(() => ({ POST: vi.fn(), PUT: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { POST, PUT } }));

const CODE = "VERA00000001";
const EMAIL = "vera@example.com";
const TICKET: ManagedTicket = {
	code: CODE,
	status: "valid",
	holder: { firstName: "Vera", lastName: "Visitor" },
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
const NOT_FOUND = refused(404, "NOT_FOUND");
const LIMIT = refused(429, "TOO_MANY_REQUESTS");

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const qrCode = () => screen.queryByRole("img");
const text = () => document.body.textContent ?? "";

async function submit(code = CODE, email = EMAIL) {
	type(m.ticket_code(), code);
	type(m.field_email(), email);
	await click(m.ticket_code_submit());
}

async function openTicket() {
	const view = await open(<TicketByCode />);
	await submit();
	return view;
}

async function rename() {
	await click(m.ticket_rename());
	type(m.field_first_name(), "Nora");
	type(m.field_last_name(), " Neu ");
	await click(m.ticket_change_submit());
}

/** Everything the page could have put the code or the address into for longer. */
function traces(client: QueryClient) {
	return JSON.stringify([
		window.location.href,
		{ ...localStorage },
		{ ...sessionStorage },
		client
			.getQueryCache()
			.getAll()
			.map(({ queryKey, state }) => [queryKey, state.data]),
	]);
}

beforeEach(() => {
	overwriteGetLocale(() => "de");
	vi.useFakeTimers({ now: NOW });
	POST.mockReset().mockResolvedValue(ok(TICKET));
	PUT.mockReset().mockResolvedValue(ok(undefined, 204));
});
afterEach(() => {
	cleanup();
	focusManager.setFocused(undefined);
	onlineManager.setOnline(true);
	vi.useRealTimers();
});

describe("the form", () => {
	it("has nothing a browser could send into the address before the script runs", () => {
		const html = renderToString(
			<TicketCodeForm isPending={false} error={null} onSubmit={() => {}} />,
		);

		expect(html).toContain("<input");
		expect(html).not.toMatch(/\sname=/);
	});

	it("opens a ticket, and leaves neither code nor address behind", async () => {
		const { queryClient, unmount } = await open(<TicketByCode />);
		await submit(` ${CODE.toLowerCase()} `, EMAIL);

		expect(POST).toHaveBeenCalledExactlyOnceWith("/ticket/lookup", {
			body: { code: CODE.toLowerCase(), email: EMAIL },
			signal: expect.any(AbortSignal),
		});
		expect(title()).toBe("Festivalticket");
		expect(qrCode()?.getAttribute("aria-label")).toContain(CODE);
		expect(text()).toContain("Vera Visitor");
		expect(traces(queryClient)).not.toMatch(/vera/i);

		unmount();
		await pass();
		expect(queryClient.getMutationCache().getAll()).toEqual([]);
	});

	it("doesn't say which of the two was wrong, and keeps them to correct", async () => {
		POST.mockResolvedValue(NOT_FOUND);
		await openTicket();

		expect(screen.getByRole("alert").textContent).toBe(
			m.ticket_code_not_found(),
		);
		expect(field(m.ticket_code()).value).toBe(CODE);
		expect(field(m.field_email()).value).toBe(EMAIL);
		expect(document.querySelector("[aria-invalid=true]")).toBeNull();
		expect(POST).toHaveBeenCalledOnce();
	});

	it.each([
		["the limit", () => LIMIT, m.error_too_many_requests],
		["no answer", lost, m.error_network],
		["500", () => refused(500, "INTERNAL"), m.error_internal],
	])("doesn't blame code or address for a failure, and doesn't try again: %s", async (_, answer, message) => {
		POST.mockImplementation(answer);
		await openTicket();
		await pass(60_000);

		expect(screen.getByRole("alert").textContent).toBe(message());
		expect(POST).toHaveBeenCalledOnce();
	});

	it("sends a second click only once: each is a try", async () => {
		await open(<TicketByCode />);
		type(m.ticket_code(), CODE);
		type(m.field_email(), EMAIL);
		POST.mockReturnValue(new Promise(() => {}));
		const look = button(m.ticket_code_submit());
		act(() => {
			look.click();
			look.click();
		});
		await pass();

		expect(POST).toHaveBeenCalledOnce();
	});
});

describe("a ticket that was opened with its code", () => {
	it("isn't asked for again by itself, and says so", async () => {
		await openTicket();
		focusManager.setFocused(false);
		await pass(10 * 60_000);
		focusManager.setFocused(true);
		await act(async () => onlineManager.setOnline(false));
		await act(async () => onlineManager.setOnline(true));
		await pass();

		expect(POST).toHaveBeenCalledOnce();
		expect(text()).toContain(
			m.ticket_code_checked({ time: "01.02.2027, 13:00" }),
		);
	});

	it("can be checked again", async () => {
		await openTicket();
		await pass(10 * 60_000);
		POST.mockResolvedValue(ok({ ...TICKET, status: "cancelled" }));
		await click(m.ticket_code_check_again());

		expect(POST).toHaveBeenLastCalledWith("/ticket/lookup", {
			body: { code: CODE, email: EMAIL },
			signal: expect.any(AbortSignal),
		});
		expect(title()).toBe(m.ticket_cancelled_title());
		expect(qrCode()).toBeNull();
		expect(text()).toContain(
			m.ticket_code_checked({ time: "01.02.2027, 13:10" }),
		);
	});

	it("goes with its QR code once code and address no longer fit", async () => {
		await openTicket();
		POST.mockResolvedValue(NOT_FOUND);
		await click(m.ticket_code_check_again());

		expect(qrCode()).toBeNull();
		expect(screen.getByRole("alert").textContent).toBe(
			m.ticket_code_not_found(),
		);
		expect(field(m.ticket_code()).value).toBe(CODE);
	});

	it.each([
		["the limit", () => LIMIT, m.error_too_many_requests],
		["no answer", lost, m.error_network],
	])("stays, as of when it was checked, if checking again fails: %s", async (_, answer, message) => {
		await openTicket();
		await pass(10 * 60_000);
		POST.mockImplementation(answer);
		await click(m.ticket_code_check_again());

		expect(qrCode()).not.toBeNull();
		expect(text()).toContain(`${m.ticket_error_stale()} ${message()}`);
		expect(text()).toContain(
			m.ticket_code_checked({ time: "01.02.2027, 13:00" }),
		);
	});

	it("makes room for another one", async () => {
		await openTicket();
		await click(m.ticket_code_other());

		expect(title()).toBe(m.ticket_code_title());
		expect(field(m.ticket_code()).value).toBe("");
		expect(field(m.field_email()).value).toBe("");
	});

	it("takes another name, and only that", async () => {
		const { queryClient } = await openTicket();
		await click(m.ticket_rename());
		expect(screen.queryByLabelText(m.field_email())).toBeNull();
		await click(m.admin_cancel());
		await rename();

		expect(PUT).toHaveBeenCalledExactlyOnceWith("/ticket/lookup/holder", {
			body: { code: CODE, email: EMAIL, firstName: "Nora", lastName: "Neu" },
			signal: expect.any(AbortSignal),
		});
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(text()).toContain("Nora Neu");
		expect(text()).toContain(m.ticket_change_done_name());
		expect(qrCode()).not.toBeNull();
		// Asking for it would have been a try
		expect(POST).toHaveBeenCalledOnce();
		expect(traces(queryClient)).not.toMatch(/vera/i);
	});

	it("has the ticket's link asked again after another name", async () => {
		const { queryClient } = await openTicket();
		const key = ticketKeys.managed("its-link");
		queryClient.setQueryData(key, TICKET);
		await rename();

		expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
	});

	it("goes back to the form if it can't be renamed because they no longer fit", async () => {
		await openTicket();
		POST.mockResolvedValue(LIMIT);
		await click(m.ticket_code_check_again());
		PUT.mockResolvedValue(NOT_FOUND);
		await rename();

		expect(screen.queryByRole("dialog")).toBeNull();
		expect(qrCode()).toBeNull();
		expect(screen.getByRole("alert").textContent).toBe(
			m.ticket_code_not_found(),
		);
	});

	it("shows that it was cancelled meanwhile", async () => {
		await openTicket();
		await rename();
		PUT.mockResolvedValue(refused(409, "CONFLICT"));
		await rename();

		expect(title()).toBe(m.ticket_cancelled_title());
		expect(qrCode()).toBeNull();
		expect(text()).not.toContain(m.ticket_change_done_name());
	});

	it.each([
		["the limit", () => LIMIT, m.ticket_change_refused_limit],
		["no answer", lost, m.ticket_change_unknown],
	])("says why the name wasn't changed, in the dialog: %s", async (_, answer, message) => {
		await openTicket();
		PUT.mockImplementation(answer);
		await rename();

		expect(screen.getByRole("dialog").textContent).toContain(message());
		expect(PUT).toHaveBeenCalledOnce();
		expect(text()).toContain("Vera Visitor");
	});
});
