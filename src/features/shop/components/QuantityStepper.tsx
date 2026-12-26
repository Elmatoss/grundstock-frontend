import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";

interface QuantityStepperProps {
	name: string;
	quantity: number;
	canAdd: boolean;
	onAdd: () => void;
	onRemove: () => void;
}

export function QuantityStepper({
	name,
	quantity,
	canAdd,
	onAdd,
	onRemove,
}: QuantityStepperProps) {
	return (
		<div className="flex items-center gap-2">
			<Button
				type="button"
				variant="outline"
				size="icon-lg"
				aria-label={m.shop_remove_one({ name })}
				disabled={quantity === 0}
				onClick={onRemove}
			>
				−
			</Button>
			<output
				aria-label={m.shop_quantity({ name })}
				className="min-w-6 text-center text-moon tabular-nums"
			>
				{quantity}
			</output>
			<Button
				type="button"
				variant="outline"
				size="icon-lg"
				aria-label={m.shop_add_one({ name })}
				disabled={!canAdd}
				onClick={onAdd}
			>
				+
			</Button>
		</div>
	);
}
