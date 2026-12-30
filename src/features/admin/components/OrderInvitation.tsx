import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";

interface OrderInvitationProps {
	invitationId: string;
	status: Order["status"];
	year: number | undefined;
}

/** For an invitation's order instead of cancelling: that goes by revoking the invitation (D87). */
export function OrderInvitation({
	invitationId,
	status,
	year,
}: OrderInvitationProps) {
	const isUnpaid = status === "reserved" || status === "awaiting_payment";
	return (
		<div className="flex flex-col items-start gap-2 text-sm">
			{isUnpaid && (
				<p className="m-0 text-moon-dim">{m.admin_order_invitation_cancel()}</p>
			)}
			<Link
				to="/admin/einladungen"
				search={{ year, invitation: invitationId }}
				// The row's id, so that the router scrolls there
				hash={invitationId}
				hashScrollIntoView={{ block: "center" }}
				className="btn btn-secondary btn-sm no-underline"
			>
				{m.admin_order_invitation_link()}
			</Link>
		</div>
	);
}
