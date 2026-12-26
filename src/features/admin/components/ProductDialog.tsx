import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { formatDateTime, formatRate } from "#/features/shop/lib/format";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { type Edition, editionKeys } from "../api/editions";
import {
	LimitTooLowError,
	type Product,
	type SellableProduct,
	saveProductMutationOptions,
} from "../api/products";
import { useSendOnce } from "../hooks/useSendOnce";
import { DATE_TIME_RANGE } from "../lib/dateTimeField";
import { PRODUCT_KIND_LABELS, PRODUCT_SHIFT_LABELS } from "../lib/labels";
import {
	MAX_PER_ORDER,
	MAX_POSITION,
	MAX_QUANTITY,
	type ProductInput,
	readProduct,
	requirementOf,
	typedProduct,
	VAT_RATES,
	vatRateOf,
} from "../lib/productForm";
import { productProblemText } from "../lib/productProblemText";
import { refusedField } from "../lib/refusal";
import { FormDialog } from "./FormDialog";
import { LocalizedFields } from "./LocalizedFields";
import { PriceTierFields } from "./PriceTierFields";
import { SelectField } from "./SelectField";

interface ProductDialogProps {
	/** Null for a new one. */
	product: SellableProduct | null;
	edition: Edition;
	/** As they are by now, which may be newer than `product`. */
	products: readonly Product[];
	onClose: () => void;
}

const KINDS = ["ticket", "shuttle"] as const;
const REQUIREMENTS = ["none", "standard", "mittelgschaftler"] as const;

export function ProductDialog({
	product,
	edition,
	products,
	onClose,
}: ProductDialogProps) {
	const client = useQueryClient();
	const save = useSendOnce(saveProductMutationOptions);
	const [input, setInput] = useState(() => typedProduct(product, products));
	// From the first try on, what's wrong is marked as it's typed
	const [isChecked, setIsChecked] = useState(false);
	const change = (typed: Partial<ProductInput>) =>
		setInput((current) => ({ ...current, ...typed }));

	const { body, problems } = readProduct(input, edition, product);
	const isMarked = isChecked && problems.size > 0;
	const errorAt = (path: string) => {
		const problem = isChecked ? problems.get(path) : undefined;
		return problem
			? productProblemText(problem, edition)
			: refusedField(save.error, path);
	};

	const current = products.find(({ id }) => id === product?.id) ?? product;
	const used = current ? current.sold + current.held : 0;
	const usedText = m.admin_product_used_count({ count: used });
	const tooLow =
		save.error instanceof LimitTooLowError ? save.error.limits : [];

	const requirement = requirementOf(input);
	const isKindChanged = product !== null && input.kind !== product.kind;
	const isShiftChanged =
		product !== null && requirement !== product.shiftRequirement;
	const inUse = isApiError(save.error, "PRODUCT_IN_USE")
		? errorMessage(save.error)
		: undefined;
	const vatRate = vatRateOf(input);
	const vatRates = [...new Set([...VAT_RATES, vatRate])];

	const onSubmit = () => {
		setIsChecked(true);
		save.reset();
		// The festival may end later by now
		if (problems.get("saleEndsAt") === "after_edition") {
			void client.invalidateQueries({ queryKey: editionKeys.list });
		}
		if (!body) return;
		save.send({ product, editionId: edition.id, body }, { onSuccess: onClose });
	};

	return (
		<FormDialog
			title={product ? m.admin_product_edit() : m.admin_product_new()}
			submitLabel={m.admin_save()}
			isPending={save.isPending}
			error={save.error}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<SelectField
				label={m.admin_kind()}
				hint={used > 0 ? m.admin_product_used() : m.admin_product_fixed_hint()}
				// Still open to be set back
				disabled={used > 0 && !isKindChanged}
				value={input.kind}
				error={(isKindChanged ? inUse : undefined) ?? errorAt("kind")}
				onChange={({ target }) => {
					const kind = KINDS.find((value) => value === target.value);
					if (kind) change({ kind });
				}}
			>
				{KINDS.map((kind) => (
					<option key={kind} value={kind}>
						{PRODUCT_KIND_LABELS[kind]()}
					</option>
				))}
			</SelectField>
			<SelectField
				label={m.admin_product_shift()}
				hint={
					input.kind === "shuttle"
						? m.admin_product_shift_not_for_shuttle()
						: used > 0
							? m.admin_product_used()
							: m.admin_product_fixed_hint()
				}
				disabled={input.kind === "shuttle" || (used > 0 && !isShiftChanged)}
				required
				value={requirement}
				error={
					(isShiftChanged ? inUse : undefined) ?? errorAt("shiftRequirement")
				}
				onChange={({ target }) =>
					change({
						requirement:
							REQUIREMENTS.find((value) => value === target.value) ?? "",
					})
				}
			>
				{requirement === "" && (
					<option value="">{m.admin_product_shift_choose()}</option>
				)}
				{REQUIREMENTS.map((value) => (
					<option key={value} value={value}>
						{PRODUCT_SHIFT_LABELS[value]()}
					</option>
				))}
			</SelectField>
			<LocalizedFields
				value={input.texts}
				error={save.error}
				onChange={(texts) => change({ texts })}
			/>
			<PriceTierFields
				tiers={input.tiers}
				errorAt={errorAt}
				tooFew={tooLow.includes("prices") ? usedText : undefined}
				onChange={(tiers, isReordered) => {
					// What was refused goes by the tiers' places
					if (isReordered) save.reset();
					change({ tiers });
				}}
			/>
			<Field
				label={m.admin_product_capacity()}
				hint={
					used > 0
						? `${m.admin_product_capacity_hint()} ${usedText}`
						: m.admin_product_capacity_hint()
				}
				type="number"
				min={1}
				max={MAX_QUANTITY}
				step={1}
				value={input.capacity}
				error={tooLow.includes("capacity") ? usedText : errorAt("capacity")}
				onChange={({ target }) => change({ capacity: target.value })}
			/>
			<SelectField
				label={m.admin_vat()}
				hint={m.admin_vat_hint()}
				value={vatRate}
				error={errorAt("vatRateBp")}
				onChange={({ target }) => change({ vatRateBp: Number(target.value) })}
			>
				{vatRates.map((rate) => (
					<option key={rate} value={rate}>
						{formatRate(rate)}
					</option>
				))}
			</SelectField>
			<Field
				label={m.admin_max_per_order()}
				type="number"
				min={1}
				max={MAX_PER_ORDER}
				step={1}
				required
				value={input.maxPerOrder}
				error={errorAt("maxPerOrder")}
				onChange={({ target }) => change({ maxPerOrder: target.value })}
			/>
			<Field
				label={m.admin_sale_start()}
				hint={m.admin_berlin_time()}
				type="datetime-local"
				{...DATE_TIME_RANGE}
				required
				value={input.saleStart}
				error={errorAt("saleStartsAt")}
				onChange={({ target }) => change({ saleStart: target.value })}
			/>
			<Field
				label={m.admin_sale_end()}
				hint={m.admin_sale_end_hint({ date: formatDateTime(edition.endsAt) })}
				type="datetime-local"
				{...DATE_TIME_RANGE}
				required
				value={input.saleEnd}
				error={errorAt("saleEndsAt")}
				onChange={({ target }) => change({ saleEnd: target.value })}
			/>
			<Field
				label={m.admin_position()}
				hint={m.admin_position_hint()}
				type="number"
				min={0}
				max={MAX_POSITION}
				step={1}
				required
				value={input.position}
				error={errorAt("position")}
				onChange={({ target }) => change({ position: target.value })}
			/>
			<label className="flex items-start gap-3 text-sm text-moon">
				<input
					type="checkbox"
					className="mt-0.5 size-4 accent-glow"
					checked={input.hidden}
					onChange={({ target }) => change({ hidden: target.checked })}
				/>
				{m.admin_product_hidden()}
			</label>
			{isMarked && !save.error && <Notice>{m.admin_form_marked()}</Notice>}
		</FormDialog>
	);
}
