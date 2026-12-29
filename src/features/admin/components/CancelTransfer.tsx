import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { cancelTransferMutationOptions, type Order } from "../api/orders";
import { useSendOnce } from "../hooks/useSendOnce";
import { ORDER_STATUS_LABELS } from "../lib/labels";
import { CancelTransferDialog } from "./CancelTransferDialog";

/** Only for an order that waits for a transfer (D82). How it went is said here, as in RecordPayment. */
export function CancelTransfer({ order }: { order: Order }) {
	const cancel = useSendOnce(cancelTransferMutationOptions(order));
	const [isOpen, setIsOpen] = useState(false);
	const isWaiting = order.transferDueDate !== null;

	if (isOpen && (isWaiting || cancel.isPending)) {
		return (
			<CancelTransferDialog
				order={order}
				cancel={cancel}
				onClose={() => {
					cancel.reset();
					setIsOpen(false);
				}}
			/>
		);
	}
	if (isWaiting) {
		return (
			<Button
				variant="outline"
				className="self-start"
				disabled={cancel.isPending}
				onClick={() => setIsOpen(true)}
			>
				{m.admin_cancel_transfer()}
			</Button>
		);
	}
	if (cancel.isSuccess && order.status === "cancelled") {
		return <Notice tone="success">{m.admin_cancel_transfer_done()}</Notice>;
	}
	return isOpen ? (
		<Notice>
			{m.admin_cancel_transfer_closed({
				status: ORDER_STATUS_LABELS[order.status](),
			})}
		</Notice>
	) : null;
}
