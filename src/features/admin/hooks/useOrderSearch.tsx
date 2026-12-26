import { createContext, type ReactNode, use, useState } from "react";

interface Kept {
	search: string;
	/** Only counts for the edition it was turned to. */
	page: { editionId: string; offset: number } | null;
}

const OrderSearchContext = createContext<
	[Kept, (next: Kept) => void] | undefined
>(undefined);

/**
 * Keeps the search and the page of the order list while its tab is open, an order's page included. Never in
 * the address: a buyer's would be in the browser's history, the analytics and the login's `redirect` (D77).
 */
export function OrderSearchProvider({ children }: { children: ReactNode }) {
	const kept = useState<Kept>({ search: "", page: null });
	return <OrderSearchContext value={kept}>{children}</OrderSearchContext>;
}

export function useOrderSearch(editionId: string) {
	const context = use(OrderSearchContext);
	if (!context) throw new Error("useOrderSearch needs an OrderSearchProvider");
	const [{ search, page }, keep] = context;
	return {
		search,
		offset: page?.editionId === editionId ? page.offset : 0,
		find: (next: string) => keep({ search: next, page: null }),
		turnTo: (offset: number) => keep({ search, page: { editionId, offset } }),
	};
}
