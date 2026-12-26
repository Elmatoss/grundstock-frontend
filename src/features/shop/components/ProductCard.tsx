import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import { formatDateTime, localized } from "../lib/format";
import { nextPriceText } from "../lib/priceLabel";
import type { SaleStatus } from "../lib/sale";
import type { ShopProduct } from "../types";
import { QuantityStepper } from "./QuantityStepper";

interface ProductCardProps {
	product: ShopProduct;
	status: SaleStatus;
	quantity: number;
	canAdd: boolean;
	onAdd: () => void;
	onRemove: () => void;
}

export function ProductCard({
	product,
	status,
	quantity,
	canAdd,
	onAdd,
	onRemove,
}: ProductCardProps) {
	const name = localized(product.name);
	const [price] = product.prices;
	const facts = [
		status === "on_sale" && nextPriceText(product),
		product.shiftRequirement !== "none" && m.shop_with_shift(),
		m.shop_max_per_order({ max: product.maxPerOrder }),
	].filter((fact) => typeof fact === "string");

	return (
		<article className="inner-edge flex flex-wrap items-start justify-between gap-4 rounded-xs border border-border bg-night-soft/50 p-5">
			<div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
				<h3 className="m-0 text-lg font-semibold text-moon">{name}</h3>
				{product.description && (
					<p className="m-0 text-sm whitespace-pre-line text-moon-dim">
						{localized(product.description)}
					</p>
				)}
				<p className="m-0 text-xs text-moon-dim">{facts.join(" · ")}</p>
			</div>
			<div className="flex flex-col items-end gap-2">
				{price && (
					<p className="m-0 text-lg font-semibold text-moon">
						{formatCents(price.priceCents)}
					</p>
				)}
				{status === "sold_out" && (
					<p className="m-0 badge">{m.shop_sold_out()}</p>
				)}
				{status === "over" && <p className="m-0 badge">{m.shop_sale_over()}</p>}
				{status === "upcoming" && (
					<p className="m-0 text-sm text-moon-dim">
						{m.shop_sale_from({ date: formatDateTime(product.saleStartsAt) })}
					</p>
				)}
				{status === "on_sale" && (
					<QuantityStepper
						name={name}
						quantity={quantity}
						canAdd={canAdd}
						onAdd={onAdd}
						onRemove={onRemove}
					/>
				)}
			</div>
		</article>
	);
}
