import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";
import type { OrderView } from "../lib/orderView";
import type { PayMethod } from "../types";

interface PayButtonProps {
	kind: NonNullable<OrderView["pay"]>;
	/** What "start" starts. */
	method: PayMethod;
	/** Mollie's page, once the API answered it. */
	checkoutUrl: string | undefined;
	isPaying: boolean;
	disabled: boolean;
	onPay: () => void;
}

function label(kind: PayButtonProps["kind"], method: PayMethod) {
	if (kind === "bank_details") return m.order_pay_bank_details();
	if (kind === "continue") return m.order_pay_continue();
	return method === "transfer" ? m.order_pay_transfer() : m.order_pay();
}

export function PayButton({
	kind,
	method,
	checkoutUrl,
	isPaying,
	disabled,
	onPay,
}: PayButtonProps) {
	// The browser is on its way there; the link is for when it didn't get through
	if (checkoutUrl) {
		return (
			<a href={checkoutUrl} className="btn btn-primary btn-lg no-underline">
				{m.order_pay_leaving()}
			</a>
		);
	}
	return (
		<Button size="lg" disabled={disabled} onClick={onPay}>
			{isPaying ? m.order_pay_starting() : label(kind, method)}
		</Button>
	);
}
