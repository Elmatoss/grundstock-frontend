import { useId } from "react";
import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { m } from "#/paraglide/messages";
import {
	MAX_QUANTITY,
	MAX_TIERS,
	nextTierId,
	pricePath,
	quantityPath,
	type TierInput,
} from "../lib/productForm";

interface PriceTierFieldsProps {
	tiers: readonly TierInput[];
	/** What's wrong with the field at a path, "prices[0].quantity" for one. */
	errorAt: (path: string) => string | undefined;
	/** Set when all quantities together are too few. */
	tooFew: string | undefined;
	/** `isReordered`: the fields' paths aren't what they were. */
	onChange: (tiers: TierInput[], isReordered?: boolean) => void;
}

/** A product's price, or its tiers in the order they sell. */
export function PriceTierFields({
	tiers,
	errorAt,
	tooFew,
	onChange,
}: PriceTierFieldsProps) {
	const noteId = useId();
	const change = (id: number, typed: Partial<TierInput>) =>
		onChange(
			tiers.map((tier) => (tier.id === id ? { ...tier, ...typed } : tier)),
		);

	return (
		<fieldset
			aria-describedby={noteId}
			className="m-0 flex flex-col gap-4 border-0 p-0"
		>
			<legend className="p-0 text-sm font-semibold text-moon">
				{m.admin_prices()}
			</legend>
			<p id={noteId} className="m-0 text-xs text-moon-dim">
				{m.admin_prices_hint()}
			</p>
			{tiers.map((tier, index) => {
				const number = index + 1;
				const isLast = number === tiers.length;
				return (
					<div
						key={tier.id}
						className="grid grid-cols-2 gap-3 rounded-xs border border-border p-3"
					>
						<Field
							label={m.admin_tier_price({ number })}
							inputMode="decimal"
							autoComplete="off"
							required
							value={tier.price}
							error={errorAt(pricePath(index))}
							onChange={({ target }) =>
								change(tier.id, { price: target.value })
							}
						/>
						<Field
							label={m.admin_tier_quantity({ number })}
							hint={isLast ? m.admin_tier_quantity_hint() : undefined}
							type="number"
							min={1}
							max={MAX_QUANTITY}
							step={1}
							required={!isLast}
							value={tier.quantity}
							error={errorAt(quantityPath(index)) ?? tooFew}
							onChange={({ target }) =>
								change(tier.id, { quantity: target.value })
							}
						/>
						{tiers.length > 1 && (
							<Button
								type="button"
								variant="secondary"
								size="sm"
								className="justify-self-start"
								aria-label={m.admin_tier_remove_item({ number })}
								onClick={() =>
									onChange(
										tiers.filter(({ id }) => id !== tier.id),
										true,
									)
								}
							>
								{m.admin_row_remove()}
							</Button>
						)}
					</div>
				);
			})}
			<Button
				type="button"
				variant="secondary"
				size="sm"
				className="self-start"
				disabled={tiers.length >= MAX_TIERS}
				onClick={() =>
					onChange([
						...tiers,
						{ id: nextTierId(tiers), price: "", quantity: "" },
					])
				}
			>
				{m.admin_tier_add()}
			</Button>
		</fieldset>
	);
}
