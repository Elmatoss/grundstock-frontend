import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Invitation } from "../api/invitations";

/** What an invitation is for. */
export function InvitationSummary({
	invitation: { product, shift },
}: {
	invitation: Pick<Invitation, "product" | "shift">;
}) {
	return (
		<>
			<div className="text-moon">{localized(product.name)}</div>
			<div className="text-moon-dim">
				{shift
					? `${localized(shift.name)}, ${formatShiftTime(shift)}`
					: m.admin_order_no_shift()}
			</div>
		</>
	);
}
