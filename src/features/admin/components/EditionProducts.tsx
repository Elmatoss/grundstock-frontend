import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import { ownCopy } from "../api/lists";
import {
	type Product,
	productListQueryOptions,
	type SellableProduct,
} from "../api/products";
import { AdminHeading } from "./AdminHeading";
import { DeleteProductDialog } from "./DeleteProductDialog";
import { EditionSelect } from "./EditionSelect";
import { ProductDialog } from "./ProductDialog";
import { ProductTable } from "./ProductTable";
import { ShiftCoverageTable } from "./ShiftCoverageTable";

interface EditionProductsProps {
	edition: Edition;
	editions: readonly Edition[];
	onPickYear: (year: number) => void;
}

type OpenDialog =
	| { kind: "edit"; product: SellableProduct | null }
	| { kind: "delete"; product: Product };

/** What an edition sells, and whether its shifts cover the tickets. */
export function EditionProducts({
	edition,
	editions,
	onPickYear,
}: EditionProductsProps) {
	const { data } = useSuspenseQuery(productListQueryOptions(edition.id));
	const [dialog, setDialog] = useState<OpenDialog | null>(null);
	const close = () => setDialog(null);

	return (
		<main className="flex flex-col gap-10">
			<AdminHeading
				title={m.admin_tab_products()}
				intro={m.admin_products_intro()}
			>
				<div className="flex flex-wrap items-end gap-3">
					<EditionSelect
						editions={editions}
						value={edition}
						onPick={onPickYear}
					/>
					<Button onClick={() => setDialog({ kind: "edit", product: null })}>
						{m.admin_product_new()}
					</Button>
				</div>
			</AdminHeading>

			<ShiftCoverageTable coverage={data.shiftCoverage} />
			<ProductTable
				products={data.products}
				onEdit={(product) =>
					setDialog({ kind: "edit", product: ownCopy(product) })
				}
				onDelete={(product) => setDialog({ kind: "delete", product })}
			/>

			{dialog?.kind === "edit" && (
				<ProductDialog
					product={dialog.product}
					edition={edition}
					products={data.products}
					onClose={close}
				/>
			)}
			{dialog?.kind === "delete" && (
				<DeleteProductDialog product={dialog.product} onClose={close} />
			)}
		</main>
	);
}
