import { useEffect, useRef } from "react";
import { Notice } from "#/features/account/components/Notice";
import { formatCents } from "#/features/order/lib/format";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { PriceChange } from "../hooks/usePriceChange";

interface OrderNoticesProps {
	/** Why the last click didn't order; null if nothing went wrong. */
	refusal: unknown;
	refusalText: (refusal: unknown) => string;
	priceChange: PriceChange | null;
}

/** Above the summary: nothing may come between that and the button. */
export function OrderNotices({
	refusal,
	refusalText,
	priceChange,
}: OrderNoticesProps) {
	const ref = useRef<HTMLDivElement>(null);
	// The button that was clicked is disabled by now, which drops the focus
	useEffect(() => {
		if (refusal) ref.current?.focus();
	}, [refusal]);

	if (!refusal && !priceChange) return null;
	const isPriceRefusal = isApiError(refusal, "PRICE_CHANGED");

	return (
		<div ref={ref} tabIndex={-1} className="flex flex-col gap-3 outline-none">
			{refusal !== null && !(isPriceRefusal && priceChange) && (
				<Notice>{refusalText(refusal)}</Notice>
			)}
			{priceChange && (
				<Notice>
					{m.shop_price_changed_to({
						from: formatCents(priceChange.from),
						to: formatCents(priceChange.to),
					})}
				</Notice>
			)}
		</div>
	);
}
