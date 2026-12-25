import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";

interface PayButtonProps {
	kind: "start" | "continue";
	/** Mollie's page, once the API answered it. */
	checkoutUrl: string | undefined;
	isPaying: boolean;
	disabled: boolean;
	onPay: () => void;
}

export function PayButton({
	kind,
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
	const label = kind === "start" ? m.order_pay() : m.order_pay_continue();
	return (
		<Button size="lg" disabled={disabled} onClick={onPay}>
			{isPaying ? m.order_pay_starting() : label}
		</Button>
	);
}
