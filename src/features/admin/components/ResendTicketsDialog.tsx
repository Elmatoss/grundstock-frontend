import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { correctedEmail } from "../lib/orderMails";
import { refusedField } from "../lib/refusal";
import { resendRefusalText } from "../lib/resendRefusal";
import { FormDialog } from "./FormDialog";
import { OrderBuyer } from "./OrderBuyer";

interface ResendTicketsDialogProps {
	order: Order;
	/** The page's own mutation, which outlives the dialog. */
	resend: { isPending: boolean; error: Error | null; reset: () => void };
	/** `email` only if it isn't the buyer's. */
	onSend: (email: string | undefined) => void;
	onClose: () => void;
}

/** Says what stops working before anything is sent, which is more with another address. */
export function ResendTicketsDialog({
	order,
	resend,
	onSend,
	onClose,
}: ResendTicketsDialogProps) {
	const [typed, setTyped] = useState("");
	const { buyer } = order;
	const email = correctedEmail(typed, buyer);
	const { error } = resend;

	return (
		<FormDialog
			title={m.admin_resend_title({ reference: order.reference })}
			intro={m.admin_resend_intro()}
			submitLabel={
				email ? m.admin_resend_submit_other() : m.admin_resend_submit()
			}
			danger={email !== undefined}
			isPending={resend.isPending}
			error={error}
			errorText={error && resendRefusalText(error)}
			onSubmit={() => onSend(email)}
			onClose={onClose}
		>
			<div className="text-sm">
				<OrderBuyer buyer={buyer} />
			</div>
			<Field
				label={m.admin_resend_email()}
				hint={
					buyer.email
						? m.admin_resend_email_hint({ email: buyer.email })
						: m.admin_resend_email_needed()
				}
				type="email"
				required={buyer.email === null}
				maxLength={254}
				// The browser would offer buyers' addresses to whoever sits here next
				autoComplete="off"
				// What the dialog says goes by it, and that has to be what was sent
				disabled={resend.isPending}
				value={typed}
				error={refusedField(error, "email")}
				onChange={({ target }) => {
					// What was refused is no longer what's typed
					if (isApiError(error, "VALIDATION_FAILED")) resend.reset();
					setTyped(target.value);
				}}
			/>
			{email ? (
				<Notice>{m.admin_resend_other()}</Notice>
			) : (
				buyer.email && (
					<p className="m-0 text-sm text-moon-dim">
						{m.admin_resend_same({ email: buyer.email })}
					</p>
				)
			)}
		</FormDialog>
	);
}
