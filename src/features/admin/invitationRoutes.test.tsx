import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { answerGet, INVITATION, OPEN_ORDER, resetSays, says } from "./testing";
import { visit } from "./testingRoutes";

const { GET } = vi.hoisted(() => ({ GET: vi.fn() }));
vi.mock("#/lib/api/client", () => ({ api: { GET } }));

const scrolledTo: string[] = [];

beforeEach(() => {
	overwriteGetLocale(() => "de");
	resetSays();
	GET.mockReset().mockImplementation(answerGet);
	scrolledTo.length = 0;
	// jsdom has none
	Element.prototype.scrollIntoView = function () {
		scrolledTo.push(this.id);
	};
	vi.stubGlobal("scrollTo", () => {});
});
afterEach(() => {
	cleanup();
	Reflect.deleteProperty(Element.prototype, "scrollIntoView");
	vi.unstubAllGlobals();
});

it("an order leads to its invitation's row, without a name or an address in the page's", async () => {
	says.orders = [{ ...OPEN_ORDER, invitationId: INVITATION.id }];
	const router = await visit(`/admin/bestellungen/${OPEN_ORDER.id}`);
	fireEvent.click(
		await screen.findByRole("link", { name: m.admin_order_invitation_link() }),
	);
	const email = await screen.findByText("mara@example.com");
	expect(email.closest("tr")?.getAttribute("aria-current")).toBe("true");
	await vi.waitFor(() => expect(scrolledTo).toContain(INVITATION.id));
	expect(router.state.location.href).toBe(
		`/admin/einladungen?year=2027&invitation=${INVITATION.id}#${INVITATION.id}`,
	);
	expect(
		screen
			.getByRole("link", { name: m.admin_tab_invitations() })
			.getAttribute("href"),
	).toBe("/admin/einladungen");
});

it("an address with something else than an id marks nothing", async () => {
	await visit("/admin/einladungen?year=2027&invitation=mara@example.com");
	const email = await screen.findByText("mara@example.com");
	expect(email.closest("tr")?.getAttribute("aria-current")).toBeNull();
});
