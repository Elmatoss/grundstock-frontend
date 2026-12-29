import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { useShop } from "../hooks/useShop";
import { shopState } from "../lib/sale";
import { Checkout } from "./Checkout";
import { EarlierOrders } from "./EarlierOrders";
import { PaymentInfo } from "./PaymentInfo";
import { PlacedOrder } from "./PlacedOrder";
import { ProductList } from "./ProductList";
import { ShopStateNotice } from "./ShopStateNotice";

export function Shop() {
	const shop = useShop();

	if (shop.placed) {
		const { placed, goToOrder, orderAgain } = shop;
		return (
			<PlacedOrder
				onContinue={() => goToOrder(placed)}
				onOrderAgain={orderAgain}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-10">
			<EarlierOrders orders={shop.orders} onOpen={shop.goToOrder} />
			<PaymentInfo
				isSignedOut={shop.account === null}
				hasTransfer={shop.hasTransfer}
			/>
			{shop.answer === undefined ? (
				shop.productsFailed ? (
					<Notice className="flex flex-wrap items-center justify-between gap-3">
						{m.error_network()}
						<Button variant="outline" size="sm" onClick={shop.reload}>
							{m.shop_retry()}
						</Button>
					</Notice>
				) : (
					<p className="m-0 text-moon-dim">{m.state_loading()}</p>
				)
			) : (
				<ShopStateNotice
					state={shopState({
						products: shop.products,
						serverTime: shop.serverTime,
					})}
				/>
			)}
			{/* No submit button in it: Enter in a field must not order */}
			<form onSubmit={(event) => event.preventDefault()}>
				<fieldset
					disabled={shop.isOrdering}
					aria-busy={shop.isOrdering}
					className="m-0 flex min-w-0 flex-col gap-10 border-0 p-0"
				>
					<ProductList
						products={shop.products}
						serverTime={shop.serverTime}
						cart={shop.cart}
						onAdd={shop.add}
						onRemove={shop.removeOne}
					/>
					{/* A saved cart is here before what's for sale is */}
					{!shop.isEmpty && shop.answer !== undefined && (
						<Checkout shop={shop} />
					)}
				</fieldset>
			</form>
		</div>
	);
}
