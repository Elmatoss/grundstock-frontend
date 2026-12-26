import { m } from "#/paraglide/messages";
import { Shop } from "./Shop";

export function ShopPage() {
	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-2xl">
				<h1 className="mb-6 font-display text-4xl text-moon">
					{m.shop_title()}
				</h1>
				<Shop />
			</div>
		</main>
	);
}
