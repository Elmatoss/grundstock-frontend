import { Button } from "#/components/ui/button";
import { formatCents } from "#/features/order/lib/format";
import { formatDateTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import {
	isSellable,
	type PriceTier,
	type Product,
	type SellableProduct,
} from "../api/products";
import { PRODUCT_KIND_LABELS, PRODUCT_SHIFT_LABELS } from "../lib/labels";
import { AdminTable } from "./AdminTable";

interface ProductTableProps {
	products: readonly Product[];
	onEdit: (product: SellableProduct) => void;
	onDelete: (product: Product) => void;
}

function tierText({ priceCents, quantity }: PriceTier, isOnly: boolean) {
	const price = formatCents(priceCents);
	if (quantity !== null) return m.admin_tier_of({ price, count: quantity });
	return isOnly ? price : m.admin_tier_rest({ price });
}

function kindText({ kind, shiftRequirement, hidden }: Product) {
	const parts = [PRODUCT_KIND_LABELS[kind]()];
	if (kind === "ticket") parts.push(PRODUCT_SHIFT_LABELS[shiftRequirement]());
	if (hidden) parts.push(m.admin_hidden());
	return parts.join(" · ");
}

/** An edition's products in the shop's order. */
export function ProductTable({
	products,
	onEdit,
	onDelete,
}: ProductTableProps) {
	return (
		<AdminTable
			label={m.admin_tab_products()}
			columns={[
				m.admin_product(),
				m.admin_prices(),
				m.admin_sold(),
				m.admin_sale(),
				m.admin_col_actions(),
			]}
			empty={m.admin_products_empty()}
			isEmpty={products.length === 0}
		>
			{products.map((product) => {
				const name = localized(product.name);
				const isUsed = product.sold + product.held > 0;
				return (
					<tr key={product.id}>
						<td>
							<p className="m-0 text-moon">{name}</p>
							<p className="mt-1 mb-0 text-moon-dim">{kindText(product)}</p>
						</td>
						<td className="whitespace-nowrap text-moon-dim">
							<ol className="m-0 list-none p-0">
								{product.prices.map((tier) => (
									<li key={tier.priceCents}>
										{tierText(tier, product.prices.length === 1)}
									</li>
								))}
							</ol>
						</td>
						<td className="whitespace-nowrap text-moon-dim">
							<p className="m-0 text-moon">
								{product.capacity === null
									? m.admin_sold_no_limit({ sold: product.sold })
									: m.admin_places_taken({
											taken: product.sold,
											capacity: product.capacity,
										})}
							</p>
							<p className="mt-1 mb-0">
								{m.admin_held({ count: product.held })}
							</p>
						</td>
						<td className="text-moon-dim">
							{m.admin_sale_window({
								start: formatDateTime(product.saleStartsAt),
								end: formatDateTime(product.saleEndsAt),
							})}
						</td>
						<td>
							<div className="flex flex-wrap gap-2">
								{isSellable(product) && (
									<Button
										variant="secondary"
										size="sm"
										aria-label={m.admin_edit_item({ name })}
										onClick={() => onEdit(product)}
									>
										{m.admin_edit()}
									</Button>
								)}
								<Button
									variant="destructive"
									size="sm"
									aria-label={m.admin_delete_item({ name })}
									// It would only be refused (PRODUCT_IN_USE)
									disabled={isUsed}
									title={isUsed ? m.admin_product_used() : undefined}
									onClick={() => onDelete(product)}
								>
									{m.admin_delete()}
								</Button>
							</div>
						</td>
					</tr>
				);
			})}
		</AdminTable>
	);
}
