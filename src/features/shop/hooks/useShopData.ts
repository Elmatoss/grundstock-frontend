import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { accountQueryOptions } from "#/features/account/api/account";
import {
	currentEditionQueryOptions,
	shiftsQueryOptions,
	shopKeys,
	shopProductsQueryOptions,
} from "../api/shop";
import { withListed } from "../lib/cart";
import { requirementsOf, type ShiftsByRequirement } from "../lib/shifts";
import { isTransferOffered } from "../lib/transferOffer";
import type { Cart } from "../types";

/** What the shop asks the API for: on opening, on coming back to the tab, and on `reload`. */
export function useShopData(pickedCart: Cart) {
	const queryClient = useQueryClient();
	const products = useQuery(shopProductsQueryOptions);
	const edition = useQuery(currentEditionQueryOptions);
	// "always": in the meantime, another tab may have signed in or out
	const account = useQuery({
		...accountQueryOptions,
		refetchOnWindowFocus: "always",
	});
	const cart = withListed(pickedCart, products.data?.products ?? []);
	const requirements = requirementsOf(cart);
	const shiftQueries = useQueries({
		queries: requirements.map(shiftsQueryOptions),
	});
	const shifts: ShiftsByRequirement = Object.fromEntries(
		requirements.map((requirement, index) => [
			requirement,
			shiftQueries[index]?.data,
		]),
	);

	return {
		cart,
		/** Undefined until it's here, null while no edition is published. */
		answer: products.data,
		hasTransfer: isTransferOffered(edition.data, null),
		/** Undefined until it's known whether anyone is signed in. */
		account: account.data,
		shifts,
		hasShifts: shiftQueries.every(({ data }) => data !== undefined),
		productsFailed: products.data === undefined && products.isError,
		accountFailed: account.data === undefined && account.isError,
		shiftsFailed: shiftQueries.some(
			({ data, isError }) => data === undefined && isError,
		),
		retryAccount: () => void account.refetch(),
		/** What's for sale and what's free, asked for again. */
		reload: () => queryClient.invalidateQueries({ queryKey: shopKeys.all }),
	};
}
