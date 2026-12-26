import { m } from "#/paraglide/messages";
import type { OrderSummary } from "../api/orders";

/** The name stays on the order when the account is deleted; the address goes with it. */
export function OrderBuyer({
	buyer: { firstName, lastName, email },
}: Pick<OrderSummary, "buyer">) {
	return (
		<>
			<div className="text-moon">{`${firstName} ${lastName}`}</div>
			<div className="text-moon-dim">
				{email ?? <em>{m.admin_order_account_deleted()}</em>}
			</div>
		</>
	);
}
