import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { refreshAccount } from "#/features/account/api/account";
import { leaveFor } from "#/features/order/lib/leaveFor";
import { orderHref } from "#/features/order/lib/orderHref";
import type { OrderAccess } from "#/features/order/types";
import { isApiError } from "#/lib/api/errors";
import { getLocale } from "#/paraglide/runtime";
import {
	createOrderMutationOptions,
	NotOrderedError,
	shopKeys,
} from "../api/shop";
import {
	addHolder,
	EMPTY_CART,
	removeHolder,
	removeLastHolder,
	removeLine,
	updateHolder,
} from "../lib/cart";
import { toOrderBody } from "../lib/orderBody";
import { lineProblems, summarize } from "../lib/pricing";
import { type Mark, marksOf, wasSignedIn } from "../lib/refusal";
import { holdersWithoutPlace } from "../lib/shifts";
import type {
	Cart,
	CartHolder,
	CreatedOrder,
	Guest,
	ShopProduct,
} from "../types";
import { useLeaveGuard } from "./useLeaveGuard";
import { usePriceChange } from "./usePriceChange";
import { useSavedShop } from "./useSavedShop";
import { useShopData } from "./useShopData";

const NO_MARKS: ReadonlySet<Mark> = new Set();

export type HolderChange = Partial<Omit<CartHolder, "id">>;

/** The cart, which this tab keeps, and its checkout, which starts anew with the page. */
export function useShop() {
	const queryClient = useQueryClient();
	const { saved, getSaved, update } = useSavedShop();
	const { guest, orders } = saved;
	const [altcha, setAltcha] = useState<string | null>(null);
	// A solution is spent once sent: every failed attempt solves a new challenge
	const [attempt, setAttempt] = useState(0);
	const [refusal, setRefusal] = useState<unknown>(null);
	const [marks, setMarks] = useState(NO_MARKS);
	const [isReloading, setIsReloading] = useState(false);
	const [placed, setPlaced] = useState<OrderAccess | null>(null);

	const data = useShopData(saved.cart);
	const { cart, account } = data;
	const order = useMutation(createOrderMutationOptions);

	const products = data.answer?.products ?? [];
	const serverTime = data.answer?.serverTime ?? 0;
	const isEmpty = cart.lines.length === 0;
	const problems = lineProblems(cart, products, serverTime);
	const summary = isEmpty ? null : summarize(cart, products, serverTime);
	const withoutPlace = holdersWithoutPlace(cart, data.shifts);
	const { priceChange, dismissPriceChange } = usePriceChange(cart, data.answer);

	const isOrdering = () =>
		queryClient.isMutating({ mutationKey: shopKeys.order }) > 0;
	useLeaveGuard(isOrdering);

	/** What was refused has been changed: its mark goes, and with the last one the notice. */
	const unmark = (isChanged: (mark: Mark) => boolean) => {
		const left = [...marks].filter((mark) => !isChanged(mark));
		if (left.length === marks.size) return;
		setMarks(new Set(left));
		if (left.length === 0) setRefusal(null);
	};

	const changeQuantity = (productId: string, next: Cart) => {
		update({ cart: next });
		const holderIds = new Set(
			next.lines.flatMap(({ holders }) => holders.map(({ id }) => id)),
		);
		unmark((mark) => {
			const [part, id = ""] = mark.split(".");
			if (part === "line") return id === productId;
			return part === "holder" && !holderIds.has(id);
		});
	};

	const changeHolder = (holderId: string, change: HolderChange) => {
		update({ cart: updateHolder(cart, holderId, change) });
		const changed = Object.keys(change).map(
			(field) => `holder.${holderId}.${field}`,
		);
		unmark((mark) => changed.includes(mark));
	};

	const changeGuest = (change: Partial<Guest>) => {
		update({ guest: { ...guest, ...change } });
		const { firstName, lastName } = change;
		// A seat's name that follows the buyer's has changed with it
		const seats = cart.lines
			.flatMap(({ holders }) => holders)
			.flatMap((holder) => [
				firstName !== undefined &&
					holder.firstName === null &&
					`holder.${holder.id}.firstName`,
				lastName !== undefined &&
					holder.lastName === null &&
					`holder.${holder.id}.lastName`,
			]);
		const changed = Object.keys(change).map((field) => `buyer.${field}`);
		unmark((mark) => changed.includes(mark) || seats.includes(mark));
	};

	const goToOrder = (access: OrderAccess) => leaveFor(orderHref(access));

	// Runs even if this page is gone by then: only this answer holds the token
	const arrive = ({ reference, accessToken }: CreatedOrder) => {
		const access = { reference, token: accessToken };
		update({ cart: EMPTY_CART, orders: [...getSaved().orders, access] });
		setAltcha(null);
		setPlaced(access);
		goToOrder(access);
	};

	const refuse = async (error: unknown, sent: Cart) => {
		setAltcha(null);
		setAttempt((count) => count + 1);
		setRefusal(error);
		const errors = isApiError(error) ? error.errors : [];
		const isOtherBuyer =
			wasSignedIn(errors) ||
			(error instanceof NotOrderedError && error.reason === "other_account");
		const refused = isOtherBuyer ? NO_MARKS : marksOf(errors, sent);
		setMarks(refused);
		update({
			cart: sent.lines
				.flatMap(({ holders }) => holders)
				.filter(({ id }) => refused.has(`holder.${id}.shiftId`))
				.reduce(
					(next, { id }) => updateHolder(next, id, { shiftId: "" }),
					getSaved().cart,
				),
		});
		const isOutdated =
			isApiError(error) && (error.status === 400 || error.status === 409);
		if (!isOutdated && !isOtherBuyer) return;
		setIsReloading(true);
		await Promise.allSettled([
			isOutdated && data.reload(),
			isOtherBuyer && refreshAccount(queryClient),
		]);
		setIsReloading(false);
	};

	const isBusy = order.isPending || isReloading;
	const canOrder =
		summary !== null &&
		altcha !== null &&
		account !== undefined &&
		data.hasShifts &&
		withoutPlace.size === 0 &&
		!isBusy;

	const submit = () => {
		if (!canOrder) return;
		// Two clicks in a row come before the button is disabled
		if (isOrdering()) return;
		setRefusal(null);
		setMarks(NO_MARKS);
		dismissPriceChange();
		const body = toOrderBody({
			cart,
			buyer: account ?? guest,
			guest: account ? null : guest,
			locale: getLocale(),
			altcha,
			expectedTotalCents: summary.totalCents,
		});
		order
			.mutateAsync({ body, accountId: account?.id ?? null })
			.then(arrive, (error) => refuse(error, cart));
	};

	return {
		...data,
		products,
		serverTime,
		isEmpty,
		problems,
		summary,
		withoutPlace,
		guest,
		buyer: account ?? guest,
		marks,
		refusal,
		priceChange,
		attempt,
		hasSolution: altcha !== null,
		setAltcha,
		isOrdering: order.isPending,
		isReloading,
		canOrder,
		orders,
		placed,
		orderAgain: () => setPlaced(null),
		add: (product: ShopProduct) =>
			changeQuantity(product.id, addHolder(cart, product)),
		removeOne: (productId: string) =>
			changeQuantity(productId, removeLastHolder(cart, productId)),
		removeAll: (productId: string) =>
			changeQuantity(productId, removeLine(cart, productId)),
		removeHolder: (productId: string, holderId: string) =>
			changeQuantity(productId, removeHolder(cart, holderId)),
		changeHolder,
		changeGuest,
		submit,
		goToOrder,
	};
}

export type Shop = ReturnType<typeof useShop>;
