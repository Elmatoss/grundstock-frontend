import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog";
import { m } from "#/paraglide/messages";
import { cancelText } from "../lib/cancelText";
import type { OrderStatus } from "../types";

interface CancelOrderDialogProps {
	order: OrderStatus;
	isCancelling: boolean;
	disabled: boolean;
	onConfirm: () => void;
}

export function CancelOrderDialog({
	order,
	isCancelling,
	disabled,
	onConfirm,
}: CancelOrderDialogProps) {
	const { consequence, warning } = cancelText(order);
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="ghost" disabled={disabled}>
					{isCancelling ? m.order_cancel_submitting() : m.order_cancel()}
				</Button>
			</DialogTrigger>
			<DialogContent className="border-border bg-night-soft">
				<DialogHeader>
					<DialogTitle className="font-display text-2xl text-moon">
						{m.order_cancel_title()}
					</DialogTitle>
					<DialogDescription className="text-base text-moon-dim">
						{consequence}
					</DialogDescription>
				</DialogHeader>
				{/* Always: a payment started on another device may not show here yet (D56) */}
				<p className="m-0 text-moon">{warning}</p>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{m.order_cancel_keep()}</Button>
					</DialogClose>
					<DialogClose asChild>
						<Button variant="destructive" onClick={onConfirm}>
							{m.order_cancel_submit()}
						</Button>
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
