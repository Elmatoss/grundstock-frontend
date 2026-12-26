import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { m } from "#/paraglide/messages";
import type { HolderChange } from "../hooks/useShop";
import type { Mark } from "../lib/refusal";
import type { BuyerName, CartHolder } from "../types";

interface HolderFieldsProps {
	productName: string;
	number: number;
	holder: CartHolder;
	/** Whose name a seat has until it's typed over. */
	buyer: BuyerName;
	marks: ReadonlySet<Mark>;
	onChange: (change: HolderChange) => void;
	onRemove: () => void;
	/** The shift, if it needs one. */
	children?: React.ReactNode;
}

export function HolderFields({
	productName,
	number,
	holder,
	buyer,
	marks,
	onChange,
	onRemove,
	children,
}: HolderFieldsProps) {
	const errorOf = (field: "firstName" | "lastName" | "email") =>
		marks.has(`holder.${holder.id}.${field}`)
			? m.shop_field_invalid()
			: undefined;

	return (
		<fieldset className="inner-edge m-0 flex min-w-0 flex-col gap-4 rounded-xs border border-border bg-night-soft/50 p-5">
			<legend className="sr-only">
				{m.shop_holder_title({ name: productName, number })}
			</legend>
			<div className="flex items-center justify-between gap-3">
				<p aria-hidden="true" className="m-0 font-semibold text-moon">
					{m.shop_holder_title({ name: productName, number })}
				</p>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					aria-label={m.shop_holder_remove_label({ name: productName, number })}
					onClick={onRemove}
				>
					{m.shop_holder_remove()}
				</Button>
			</div>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field
					label={m.field_first_name()}
					autoComplete="off"
					maxLength={100}
					required
					value={holder.firstName ?? buyer.firstName}
					error={errorOf("firstName")}
					onChange={({ target }) => onChange({ firstName: target.value })}
				/>
				<Field
					label={m.field_last_name()}
					autoComplete="off"
					maxLength={100}
					required
					value={holder.lastName ?? buyer.lastName}
					error={errorOf("lastName")}
					onChange={({ target }) => onChange({ lastName: target.value })}
				/>
			</div>
			<Field
				label={m.shop_holder_email()}
				type="email"
				autoComplete="off"
				maxLength={254}
				hint={m.shop_holder_email_hint()}
				value={holder.email}
				error={errorOf("email")}
				onChange={({ target }) => onChange({ email: target.value })}
			/>
			{children}
		</fieldset>
	);
}
