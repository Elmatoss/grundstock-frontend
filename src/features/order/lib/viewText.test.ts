import { describe, expect, it } from "vitest";
import { m } from "#/paraglide/messages";
import type { OrderStatus } from "../types";
import type { OrderViewKind } from "./orderView";
import { viewText } from "./viewText";

const params = { amount: "45,00 €", date: "15. Dezember 2026" };

function text(kind: OrderViewKind, overrides: Partial<OrderStatus> = {}) {
	const { title, text } = viewText(kind, {
		status: "cancelled",
		reservedUntil: "2026-12-01T12:30:00.000Z",
		totalCents: 4500,
		paymentStatus: null,
		transferDueDate: null,
		refund: null,
		transferOffered: false,
		byInvitation: true,
		...overrides,
	});
	return { title: title(), text: text(params) };
}

describe("viewText", () => {
	it.each([
		"cancelled_open",
		"cancelled_processing",
		"transfer_cancelled",
		"transfer_expired",
	] as const)("doesn't promise an invitee their money back while it can get the ticket: %s", (kind) => {
		const { text: shown } = text(kind);

		expect(shown).toContain("bekommst du dein Ticket");
		expect(shown).toContain("Sonst geht dein Geld an dich zurück");
		expect(shown).not.toBe(text(kind, { byInvitation: false }).text);
	});

	it.each([
		"reserved",
		"expired",
		"expired_returned",
		"cancelled",
		"cancelled_returned",
	] as const)("doesn't say that an invitee's place is free again: %s", (kind) => {
		expect(text(kind).text).not.toMatch(/Plätze|wieder frei/);
	});

	it("says it as in the shop where nothing differs", () => {
		expect(text("transfer_waiting")).toEqual(
			text("transfer_waiting", { byInvitation: false }),
		);
	});

	it.each([
		["expired_refund", m.order_expired_title()],
		["cancelled_refund", m.order_cancelled_title()],
	] as const)("names what goes back once the invitation was gone: %s", (kind, title) => {
		const refund = { reason: "invitation_taken", amountCents: 4500 } as const;

		expect(text(kind, { refund })).toEqual({
			title,
			text: m.order_invitation_taken_text(params),
		});
	});

	it.each([
		"expired_refund",
		"cancelled_refund",
	] as const)("doesn't blame the cancelling when the places were gone: %s", (kind) => {
		const refund = { reason: "sold_out", amountCents: 4500 } as const;

		expect(text(kind, { refund }).text).toBe(
			m.order_expired_refund_text(params),
		);
	});

	it.each([
		"paid_refund",
		"refunded_refund",
	] as const)("tells of the ticket first when the order was paid all the same: %s", (kind) => {
		const refund = { reason: "invitation_taken", amountCents: 4500 } as const;

		expect(text(kind, { refund })).toEqual(
			text(kind, { refund, byInvitation: false }),
		);
		expect(text(kind, { refund }).text).toContain("Deine Tickets");
	});

	it("says nothing of a payment when there was nothing to pay", () => {
		expect(text("paid", { totalCents: 0 })).toEqual({
			title: m.order_free_title(),
			text: m.order_paid_text(),
		});
		expect(text("paid").title).toBe(m.order_paid_title());
	});
});
