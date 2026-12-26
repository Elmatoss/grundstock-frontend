import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { type Order, recordPaymentMutationOptions } from "../api/orders";
import { useSendOnce } from "../hooks/useSendOnce";
import { ORDER_STATUS_LABELS } from "../lib/labels";
import { isPayable } from "../lib/orderPayment";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

/**
 * The button, its dialog, and how it went. The dialog goes once there's nothing left to record, also when
 * the answer was lost or somebody else was faster, so what happened is said here.
 */
export function RecordPayment({ order }: { order: Order }) {
	const record = useSendOnce(recordPaymentMutationOptions(order));
	const [isOpen, setIsOpen] = useState(false);
	const payable = isPayable(order);

	if (isOpen && (payable || record.isPending)) {
		return (
			<RecordPaymentDialog
				order={order}
				record={record}
				onClose={() => {
					record.reset();
					setIsOpen(false);
				}}
			/>
		);
	}
	if (payable) {
		return (
			<Button
				className="self-start"
				disabled={record.isPending}
				onClick={() => setIsOpen(true)}
			>
				{m.admin_record_payment()}
			</Button>
		);
	}
	if (record.isSuccess && order.status === "paid") {
		const { email } = order.buyer;
		return (
			<Notice tone="success">
				{email
					? m.admin_record_payment_done({ email })
					: m.admin_record_payment_done_no_mail()}
			</Notice>
		);
	}
	return isOpen ? (
		<Notice>
			{m.admin_record_payment_closed({
				status: ORDER_STATUS_LABELS[order.status](),
			})}
		</Notice>
	) : null;
}
