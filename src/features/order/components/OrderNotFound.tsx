import { AuthCard } from "#/features/account/components/AuthCard";
import { m } from "#/paraglide/messages";
import { OrderContact } from "./OrderContact";

export function OrderNotFound() {
	return (
		<AuthCard title={m.invalid_link_title()} footer={<OrderContact />}>
			<p className="m-0 text-moon-dim">{m.order_not_found_text()}</p>
		</AuthCard>
	);
}
