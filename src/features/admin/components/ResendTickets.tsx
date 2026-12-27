import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { type Order, resendTicketsMutationOptions } from "../api/orders";
import { useLostResend } from "../hooks/useLostResend";
import { useSendOnce } from "../hooks/useSendOnce";
import { ORDER_STATUS_LABELS } from "../lib/labels";
import { forgetLostResend } from "../lib/lostResend";
import { hasNewMails } from "../lib/orderMails";
import { ResendTicketsDialog } from "./ResendTicketsDialog";

/**
 * The button, its dialog, and how it went. The dialog goes once there are new mails, also when the answer
 * was lost or another admin was faster: sending once more would kill the links in them.
 */
export function ResendTickets({ order }: { order: Order }) {
	const resend = useSendOnce(resendTicketsMutationOptions(order));
	const lost = useLostResend(order.id);
	const [isOpen, setIsOpen] = useState(false);
	/** The mails as the dialog last opened with them, or as an earlier visit's try did. */
	const [opened, setOpened] = useState(lost);
	const seen = opened ?? lost;
	const isPaid = order.status === "paid";
	const isOvertaken = seen !== null && hasNewMails(seen, order);
	const isDone = resend.isSuccess || isOvertaken || !isPaid;

	if (seen && isOpen && (resend.isPending || !isDone)) {
		return (
			<ResendTicketsDialog
				order={order}
				resend={resend}
				onSend={(email) =>
					resend.send({ email, buyerEmail: order.buyer.email, seen })
				}
				onClose={() => setIsOpen(false)}
			/>
		);
	}

	const notice = () => {
		if (!seen || resend.isPending) return null;
		if (resend.isSuccess) {
			return <Notice tone="success">{m.admin_resend_done()}</Notice>;
		}
		if (!isPaid) {
			// Only for whoever was about to send: a try from an earlier visit is settled with that
			return isOpen ? (
				<Notice>
					{m.admin_resend_closed({
						status: ORDER_STATUS_LABELS[order.status](),
					})}
				</Notice>
			) : null;
		}
		if (isOvertaken) return <Notice>{m.admin_resend_new_mails()}</Notice>;
		return lost && <Notice>{m.admin_resend_no_answer()}</Notice>;
	};

	return (
		<>
			{notice()}
			{isPaid && (
				<Button
					className="self-start"
					variant="secondary"
					disabled={resend.isPending}
					onClick={() => {
						resend.reset();
						// The notice above has said that they're new
						if (isOvertaken) forgetLostResend(order.id);
						setOpened(order.mails.map(({ id }) => id));
						setIsOpen(true);
					}}
				>
					{m.admin_resend()}
				</Button>
			)}
		</>
	);
}
