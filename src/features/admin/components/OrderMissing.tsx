import { m } from "#/paraglide/messages";
import { AdminHeading } from "./AdminHeading";
import { BackToOrders } from "./BackToOrders";

export function OrderMissing() {
	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={m.admin_order()} intro={m.admin_order_missing()} />
			<BackToOrders />
		</main>
	);
}
