import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { TierSales } from "../api/sales";
import { ShareBar } from "./ShareBar";

/** How far each of a product's price tiers is used up. Without a quantity there's nothing to draw a bar to. */
export function TierProgress({ tiers }: { tiers: readonly TierSales[] }) {
	return (
		<ol className="m-0 flex min-w-52 list-none flex-col gap-3 p-0">
			{tiers.map(({ priceCents, quantity, sold, held }) => (
				<li key={priceCents} className="flex flex-col gap-1">
					<div className="flex justify-between gap-4 whitespace-nowrap">
						<span className="text-moon-dim">{formatCents(priceCents)}</span>{" "}
						<span className="text-moon">
							{quantity === null
								? m.admin_sales_tier_open({ count: sold })
								: m.admin_places_taken({ taken: sold, capacity: quantity })}
						</span>
					</div>
					{quantity !== null && (
						<ShareBar whole={quantity} filled={sold} pending={held} />
					)}
					{held > 0 && (
						<span className="text-moon-dim">
							{m.admin_held({ count: held })}
						</span>
					)}
				</li>
			))}
		</ol>
	);
}
