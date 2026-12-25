import { getRouteApi } from "@tanstack/react-router";
import { Order } from "./Order";
import { OrderNotFound } from "./OrderNotFound";

const route = getRouteApi("/bestellung");

/** An order as its link shows it, to a guest too; also where Mollie sends the buyer back to. */
export function OrderPage() {
	const { reference, token } = route.useSearch();

	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-md">
				{reference && token ? (
					<Order key={token} access={{ reference, token }} />
				) : (
					<OrderNotFound />
				)}
			</div>
		</main>
	);
}
