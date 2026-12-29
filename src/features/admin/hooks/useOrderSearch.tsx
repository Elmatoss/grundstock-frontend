import { createContext, type ReactNode, use, useState } from "react";

interface Kept {
	search: string;
	/** Only the orders that wait for a bank transfer. */
	openTransfer: boolean;
	/** Only counts for the edition it was turned to. */
	page: { editionId: string; offset: number } | null;
}

const OrderSearchContext = createContext<
	[Kept, (next: Kept) => void] | undefined
>(undefined);

/**
 * Keeps the search, the filter and the page of the order list while its tab is open, an order's page included. Never in
 * the address: a buyer's would be in the browser's history, the analytics and the login's `redirect` (D77).
 */
export function OrderSearchProvider({ children }: { children: ReactNode }) {
	const kept = useState<Kept>({
		search: "",
		openTransfer: false,
		page: null,
	});
	return <OrderSearchContext value={kept}>{children}</OrderSearchContext>;
}

export function useOrderSearch(editionId: string) {
	const context = use(OrderSearchContext);
	if (!context) throw new Error("useOrderSearch needs an OrderSearchProvider");
	const [current, keep] = context;
	const { search, openTransfer, page } = current;
	return {
		search,
		openTransfer,
		offset: page?.editionId === editionId ? page.offset : 0,
		find: (next: string) => keep({ ...current, search: next, page: null }),
		filter: (next: boolean) =>
			keep({ ...current, openTransfer: next, page: null }),
		turnTo: (offset: number) =>
			keep({ ...current, page: { editionId, offset } }),
	};
}
