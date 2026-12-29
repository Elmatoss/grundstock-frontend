import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { cancelTransferRefusal } from "../lib/cancelTransferRefusal";
import { FormDialog } from "./FormDialog";
import { OrderBuyer } from "./OrderBuyer";

interface CancelTransferDialogProps {
	order: Order;
	/** The page's own mutation, which outlives the dialog. */
	cancel: {
		isPending: boolean;
		error: Error | null;
		send: () => void;
		reset: () => void;
	};
	onClose: () => void;
}

export function CancelTransferDialog({
	order,
	cancel,
	onClose,
}: CancelTransferDialogProps) {
	const { email } = order.buyer;
	return (
		<FormDialog
			title={m.admin_cancel_transfer_title({ reference: order.reference })}
			intro={m.admin_cancel_transfer_intro()}
			submitLabel={m.admin_cancel_transfer()}
			closeLabel={m.order_cancel_keep()}
			danger
			isPending={cancel.isPending}
			error={cancel.error}
			errorText={cancel.error && cancelTransferRefusal(cancel.error)}
			onSubmit={() => {
				cancel.reset();
				cancel.send();
			}}
			onClose={onClose}
		>
			<div className="text-sm">
				<OrderBuyer buyer={order.buyer} />
			</div>
			<p className="m-0 text-sm text-moon-dim">
				{email
					? m.admin_cancel_transfer_mail({ email })
					: m.admin_cancel_transfer_no_mail()}
			</p>
		</FormDialog>
	);
}
