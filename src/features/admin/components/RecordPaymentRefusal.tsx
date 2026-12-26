import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Order } from "../api/orders";
import { type SoldOutPart, soldOutParts } from "../lib/orderPayment";

function partText({ line, holder }: SoldOutPart) {
	const product = localized(line.productName);
	if (!holder?.shift) return m.admin_record_payment_sold_out_line({ product });
	return m.admin_record_payment_sold_out_shift({
		holder: `${holder.firstName} ${holder.lastName}`,
		shift: `${localized(holder.shift.name)}, ${formatShiftTime(holder.shift)}`,
	});
}

interface RecordPaymentRefusalProps {
	error: Error;
	order: Order;
}

/** Why a payment wasn't recorded, or that nobody knows. */
export function RecordPaymentRefusal({
	error,
	order,
}: RecordPaymentRefusalProps) {
	// A 502 too: it may be a proxy's, with the payment recorded all the same
	if (isOutcomeUnknown(error)) return m.admin_record_payment_no_answer();
	if (isApiError(error, "CONFLICT")) return m.admin_record_payment_conflict();
	if (isApiError(error, "PAYMENT_UNDER_WAY")) {
		return m.admin_record_payment_under_way();
	}
	if (isApiError(error, "INVITATION_TAKEN")) {
		return m.admin_record_payment_invitation();
	}
	if (!isApiError(error, "SOLD_OUT")) return errorMessage(error);
	// Two lines of one product are one thing that's sold out; two holders are two places
	const parts = soldOutParts(error.errors, order).filter(
		({ line, holder }, index, all) =>
			holder ||
			index ===
				all.findIndex(
					(part) => !part.holder && part.line.productId === line.productId,
				),
	);
	return (
		<>
			{m.admin_record_payment_sold_out()}
			{parts.length > 0 && (
				<ul className="mt-2 mb-0 pl-5">
					{parts.map((part, index) => (
						// Two holders can have the same name and shift
						// biome-ignore lint/suspicious/noArrayIndexKey: see above
						<li key={index}>{partText(part)}</li>
					))}
				</ul>
			)}
		</>
	);
}
