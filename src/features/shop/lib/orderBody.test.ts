import { describe, expect, it } from "vitest";
import { BAR_SHIFT, cartOf, SHUTTLE, TICKET } from "../fixtures";
import { updateHolder } from "./cart";
import { toOrderBody } from "./orderBody";

const guest = {
	email: " vera@example.org ",
	firstName: " Vera ",
	lastName: "Beispiel",
};
const base = {
	buyer: guest,
	locale: "de",
	altcha: "solution",
	expectedTotalCents: 9000,
} as const;
const cart = cartOf(
	{ product: TICKET, shiftIds: [BAR_SHIFT] },
	{ product: SHUTTLE, shiftIds: [""] },
);

describe("toOrderBody", () => {
	it("gives a guest's details, and a shift only where one is needed", () => {
		expect(toOrderBody({ ...base, cart, guest })).toEqual({
			email: "vera@example.org",
			firstName: "Vera",
			lastName: "Beispiel",
			locale: "de",
			altcha: "solution",
			termsAccepted: true,
			expectedTotalCents: 9000,
			lines: [
				{
					productId: TICKET.id,
					holders: [
						{ firstName: "Vera1", lastName: "Beispiel", shiftId: BAR_SHIFT },
					],
				},
				{
					productId: SHUTTLE.id,
					holders: [{ firstName: "Vera2", lastName: "Beispiel" }],
				},
			],
		});
	});

	it("gives none of the four fields while signed in", () => {
		const body = toOrderBody({ ...base, cart, guest: null });
		for (const field of ["email", "firstName", "lastName", "locale"]) {
			expect(body).not.toHaveProperty(field);
		}
	});

	it("puts the buyer's name on a seat that follows it, and a holder's address on their ticket", () => {
		const named = updateHolder(
			updateHolder(cart, "2", { firstName: null, lastName: null }),
			"1",
			{ email: " kim@example.org " },
		);
		const [ticket, seat] = toOrderBody({ ...base, cart: named, guest }).lines;
		expect(ticket?.holders[0]?.email).toBe("kim@example.org");
		expect(seat?.holders[0]).toEqual({
			firstName: "Vera",
			lastName: "Beispiel",
		});
	});
});
