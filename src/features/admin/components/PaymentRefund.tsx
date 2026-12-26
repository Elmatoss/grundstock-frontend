import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import type { PaymentRefund as Refund } from "../api/orders";
import { REFUND_KIND_LABELS, REFUND_REASON_LABELS } from "../lib/labels";
import { formatMoment } from "../lib/moment";
import { refundState } from "../lib/money";

const at = (instant: string | null) => (instant ? formatMoment(instant) : "—");

const STATE_TEXTS = {
	waiting: () => m.admin_refund_waiting(),
	gone: ({ movedAt }) => m.admin_refund_gone({ date: at(movedAt) }),
	came_back: ({ movedAt, cameBackAt }) =>
		m.admin_refund_came_back({ left: at(movedAt), back: at(cameBackAt) }),
	// Ours is called off when the money goes back another way, which has no row here until it has moved
	never_left: ({ kind, status }) =>
		kind === "automatic" && status === "cancelled"
			? m.admin_refund_called_off()
			: m.admin_refund_never_left(),
} satisfies Record<ReturnType<typeof refundState>, (refund: Refund) => string>;

/** One refund or chargeback: what it is, why, and where the money is. */
export function PaymentRefund({ refund }: { refund: Refund }) {
	const { kind, reason, amountCents } = refund;
	return (
		<>
			<div className="text-moon">
				{REFUND_KIND_LABELS[kind]()}: {formatCents(amountCents)}
			</div>
			<div>{STATE_TEXTS[refundState(refund)](refund)}</div>
			{reason && <div>{REFUND_REASON_LABELS[reason]()}</div>}
		</>
	);
}
