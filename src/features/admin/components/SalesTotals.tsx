import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { EditionSales } from "../api/sales";

function sumOf(
	products: EditionSales["products"],
	field: "revenueCents" | "refundedCents",
) {
	return products.reduce((sum, product) => sum + product[field], 0);
}

/**
 * An edition's money. Only what went back in part is still in the revenue (D93). Tickets aren't added up:
 * a shuttle's seats among the festival's tickets would say nothing.
 */
export function SalesTotals({
	sales: { products, partlyRefundedCents },
}: {
	sales: EditionSales;
}) {
	const revenueCents = sumOf(products, "revenueCents");
	const totals = [
		{
			label: m.admin_sales_revenue(),
			cents: revenueCents,
			hint: m.admin_sales_revenue_hint(),
		},
		{
			label: m.admin_sales_partly(),
			cents: partlyRefundedCents,
			hint: m.admin_sales_partly_hint(),
		},
		{
			label: m.admin_sales_kept(),
			cents: revenueCents - partlyRefundedCents,
			hint: m.admin_sales_kept_hint(),
		},
		{
			label: m.admin_sales_refunded(),
			cents: sumOf(products, "refundedCents"),
			hint: m.admin_sales_refunded_hint(),
		},
	];
	return (
		<section aria-label={m.admin_sales_totals()}>
			<dl className="m-0 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{totals.map(({ label, cents, hint }) => (
					<div
						key={label}
						className="rounded-xs border border-border bg-night-soft/50 p-4"
					>
						<dt className="text-sm font-semibold text-moon-dim">{label}</dt>
						<dd className="mt-2 ml-0 text-2xl font-semibold text-moon">
							{formatCents(cents)}
						</dd>
						<dd className="mt-2 ml-0 text-sm text-moon-dim">{hint}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
