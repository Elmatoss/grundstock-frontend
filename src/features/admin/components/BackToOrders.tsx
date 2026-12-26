import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";

/** The list has kept its search and page, so this leads back to the same rows. */
export function BackToOrders({ year }: { year?: number }) {
	return (
		<Link
			to="/admin/bestellungen"
			search={{ year }}
			className="self-start text-sm"
		>
			{m.admin_back_to_orders()}
		</Link>
	);
}
