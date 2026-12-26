import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { deleteProductMutationOptions, type Product } from "../api/products";
import { useSendOnce } from "../hooks/useSendOnce";
import { FormDialog } from "./FormDialog";

interface DeleteProductDialogProps {
	product: Product;
	onClose: () => void;
}

export function DeleteProductDialog({
	product,
	onClose,
}: DeleteProductDialogProps) {
	const remove = useSendOnce(deleteProductMutationOptions);
	return (
		<FormDialog
			title={m.admin_product_delete()}
			intro={m.admin_delete_text({ name: localized(product.name) })}
			submitLabel={m.admin_delete()}
			danger
			isPending={remove.isPending}
			error={remove.error}
			onSubmit={() =>
				remove.send(
					{ id: product.id, editionId: product.editionId },
					{ onSuccess: onClose },
				)
			}
			onClose={onClose}
		/>
	);
}
