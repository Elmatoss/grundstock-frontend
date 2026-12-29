import { m } from "#/paraglide/messages";
import type { PayMethod } from "../types";

interface PaymentChoiceProps {
	method: PayMethod;
	disabled: boolean;
	onPick: (method: PayMethod) => void;
}

/** Asked here, since Mollie doesn't tell us which method a buyer picks on its page (D57). */
export function PaymentChoice({
	method,
	disabled,
	onPick,
}: PaymentChoiceProps) {
	const options = [
		{
			value: "online",
			label: m.order_method_online(),
			hint: m.shop_payment_methods_online(),
		},
		{
			value: "transfer",
			label: m.order_method_transfer(),
			hint: m.order_method_transfer_hint(),
		},
	] as const;

	return (
		<fieldset
			disabled={disabled}
			className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0"
		>
			<legend className="mb-3 p-0 text-sm text-moon-dim">
				{m.order_method()}
			</legend>
			{options.map(({ value, label, hint }) => (
				<label key={value} className="flex items-start gap-3 text-moon">
					<input
						type="radio"
						name="method"
						aria-labelledby={`method-${value}`}
						aria-describedby={`method-${value}-hint`}
						value={value}
						checked={method === value}
						onChange={() => onPick(value)}
						className="mt-1 size-4 shrink-0 accent-glow"
					/>
					<span>
						<span id={`method-${value}`}>{label}</span>
						<span
							id={`method-${value}-hint`}
							className="block text-sm text-moon-dim"
						>
							{hint}
						</span>
					</span>
				</label>
			))}
		</fieldset>
	);
}
