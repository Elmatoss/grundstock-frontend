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

interface CancelOrderDialogProps {
	/** The order waits for a transfer, whose money may be on its way. */
	isTransfer: boolean;
	isCancelling: boolean;
	disabled: boolean;
	onConfirm: () => void;
}

export function CancelOrderDialog({
	isTransfer,
	isCancelling,
	disabled,
	onConfirm,
}: CancelOrderDialogProps) {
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
						{m.order_cancel_text()}
					</DialogDescription>
				</DialogHeader>
				{/* Always: a payment started on another device may not show here yet (D56) */}
				<p className="m-0 text-moon">
					{isTransfer ? m.order_cancel_transfer() : m.order_cancel_open()}
				</p>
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
