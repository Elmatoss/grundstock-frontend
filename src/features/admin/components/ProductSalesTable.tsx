import { formatCents } from "#/features/order/lib/format";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { ProductSales } from "../api/sales";
import { PRODUCT_KIND_LABELS } from "../lib/labels";
import { AdminTable } from "./AdminTable";
import { SalesSection } from "./SalesSection";
import { TierProgress } from "./TierProgress";

/** What became of each product's tickets, the hidden and the unsold ones' too, in the shop's order. */
export function ProductSalesTable({
	products,
}: {
	products: readonly ProductSales[];
}) {
	return (
		<SalesSection
			title={m.admin_sales_products()}
			intro={m.admin_sales_products_intro()}
		>
			<AdminTable
				label={m.admin_sales_products()}
				columns={[
					m.admin_product(),
					m.admin_sold(),
					m.admin_sales_held(),
					m.admin_sales_revenue(),
					m.admin_sales_refunded(),
					m.admin_sales_tiers(),
				]}
				empty={m.admin_products_empty()}
				isEmpty={products.length === 0}
			>
				{products.map((product) => (
					<tr key={product.id} className="align-top">
						<td>
							<p className="m-0 text-moon">{localized(product.name)}</p>
							<p className="mt-1 mb-0 text-moon-dim">
								{PRODUCT_KIND_LABELS[product.kind]()}
								{product.hidden && ` · ${m.admin_hidden()}`}
							</p>
						</td>
						<td className="whitespace-nowrap text-moon">
							{product.capacity === null
								? m.admin_sold_no_limit({ sold: product.sold })
								: m.admin_places_taken({
										taken: product.sold,
										capacity: product.capacity,
									})}
						</td>
						<td className="text-moon">{product.held}</td>
						<td className="whitespace-nowrap text-moon">
							{formatCents(product.revenueCents)}
						</td>
						<td className="whitespace-nowrap">
							{product.refunded > 0 ? (
								<>
									<p className="m-0 text-moon">{product.refunded}</p>
									<p className="mt-1 mb-0 text-moon-dim">
										{formatCents(product.refundedCents)}
									</p>
								</>
							) : (
								<span className="text-moon-dim">—</span>
							)}
						</td>
						<td>
							<TierProgress tiers={product.tiers} />
						</td>
					</tr>
				))}
			</AdminTable>
		</SalesSection>
	);
}
