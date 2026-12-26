import { m } from "#/paraglide/messages";
import { canAdd, quantityOf } from "../lib/cart";
import { saleStatus } from "../lib/sale";
import type { Cart, ShopProduct } from "../types";
import { ProductCard } from "./ProductCard";

const GROUPS = [
	{ title: () => m.shop_group_ticket(), kinds: ["ticket"] },
	{ title: () => m.shop_group_shuttle(), kinds: ["shuttle"] },
	{ title: () => m.shop_group_other(), kinds: ["merch", "token"] },
] as const satisfies {
	title: () => string;
	kinds: ShopProduct["kind"][];
}[];

interface ProductListProps {
	products: ShopProduct[];
	serverTime: number;
	cart: Cart;
	onAdd: (product: ShopProduct) => void;
	onRemove: (productId: string) => void;
}

export function ProductList({
	products,
	serverTime,
	cart,
	onAdd,
	onRemove,
}: ProductListProps) {
	return GROUPS.map(({ title, kinds }) => {
		const listed = products.filter(({ kind }) =>
			kinds.some((known) => known === kind),
		);
		if (listed.length === 0) return null;
		return (
			<section key={kinds[0]} className="flex flex-col gap-4">
				<h2 className="m-0 font-display text-2xl text-moon">{title()}</h2>
				{listed.map((product) => (
					<ProductCard
						key={product.id}
						product={product}
						status={saleStatus(product, serverTime)}
						quantity={quantityOf(cart, product.id)}
						canAdd={canAdd(cart, product)}
						onAdd={() => onAdd(product)}
						onRemove={() => onRemove(product.id)}
					/>
				))}
			</section>
		);
	});
}
