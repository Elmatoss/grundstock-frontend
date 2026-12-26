import type { BuyerName, Cart, Guest, OrderBody } from "../types";

interface OrderBodyInput {
	cart: Cart;
	/** Who the seats go to whose name follows the buyer's. */
	buyer: BuyerName;
	/** Null while signed in: the API refuses a guest's fields then. */
	guest: Guest | null;
	locale: NonNullable<OrderBody["locale"]>;
	altcha: string;
	expectedTotalCents: number;
}

export function toOrderBody({
	cart,
	buyer,
	guest,
	locale,
	altcha,
	expectedTotalCents,
}: OrderBodyInput): OrderBody {
	return {
		...(guest && {
			email: guest.email.trim(),
			firstName: guest.firstName.trim(),
			lastName: guest.lastName.trim(),
			locale,
		}),
		altcha,
		termsAccepted: true,
		expectedTotalCents,
		lines: cart.lines.map(({ product, holders }) => ({
			productId: product.id,
			holders: holders.map(({ firstName, lastName, email, shiftId }) => ({
				firstName: (firstName ?? buyer.firstName).trim(),
				lastName: (lastName ?? buyer.lastName).trim(),
				...(email.trim() && { email: email.trim() }),
				...(product.shiftRequirement !== "none" && { shiftId }),
			})),
		})),
	};
}
