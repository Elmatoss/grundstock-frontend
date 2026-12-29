import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { formatCents } from "#/features/order/lib/format";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { DATE_TIME_RANGE } from "../lib/dateTimeField";
import { formatMoment } from "../lib/moment";
import { strayCents } from "../lib/money";
import { type PaidAtProblem, readPaidAt } from "../lib/orderPayment";
import { FormDialog } from "./FormDialog";
import { OrderBuyer } from "./OrderBuyer";
import { RecordPaymentRefusal } from "./RecordPaymentRefusal";

interface RecordPaymentDialogProps {
	order: Order;
	/** The page's own mutation, which outlives the dialog. */
	record: {
		isPending: boolean;
		error: Error | null;
		send: (payment: { paidAt: string | undefined }) => void;
		reset: () => void;
	};
	onClose: () => void;
}

const PROBLEM_TEXTS = {
	skipped: () => m.admin_time_skipped(),
	before_order: () => m.admin_paid_at_before_order(),
} satisfies Record<PaidAtProblem, () => string>;

export function RecordPaymentDialog({
	order,
	record,
	onClose,
}: RecordPaymentDialogProps) {
	const [typed, setTyped] = useState("");
	const [isChecked, setIsChecked] = useState(false);
	const read = readPaidAt(typed, order);
	const problem = isChecked && "problem" in read ? read.problem : undefined;
	const isInFuture = isApiError(record.error, "VALIDATION_FAILED");
	const amount = formatCents(order.totalCents);
	const stray = strayCents(order);

	const onSubmit = () => {
		setIsChecked(true);
		record.reset();
		if ("problem" in read) return;
		record.send({ paidAt: read.paidAt });
	};

	return (
		<FormDialog
			title={m.admin_record_payment_title({ reference: order.reference })}
			intro={m.admin_record_payment_intro()}
			submitLabel={m.admin_record_payment_submit({ amount })}
			isPending={record.isPending}
			error={record.error}
			errorText={
				record.error && (
					<RecordPaymentRefusal error={record.error} order={order} />
				)
			}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<div className="text-sm">
				<OrderBuyer buyer={order.buyer} />
			</div>
			<p className="m-0 text-sm text-moon-dim">
				{m.admin_record_payment_hold({
					date: formatMoment(order.reservedUntil),
				})}
			</p>
			{order.payments.some(({ status }) => status === "open") && (
				<p className="m-0 text-sm text-moon-dim">
					{order.transferDueDate
						? m.admin_record_payment_transfer()
						: m.admin_record_payment_open()}
				</p>
			)}
			{stray > 0 && (
				<Notice>
					{m.admin_record_payment_stray({ amount: formatCents(stray) })}
				</Notice>
			)}
			<Field
				label={m.admin_paid_at()}
				hint={m.admin_paid_at_hint()}
				type="datetime-local"
				{...DATE_TIME_RANGE}
				value={typed}
				error={
					problem
						? PROBLEM_TEXTS[problem]()
						: isInFuture
							? m.admin_paid_at_future()
							: undefined
				}
				onChange={({ target }) => {
					// What was refused is no longer what's typed
					if (isInFuture) record.reset();
					setTyped(target.value);
				}}
			/>
			{problem && <Notice>{m.admin_form_marked()}</Notice>}
		</FormDialog>
	);
}
