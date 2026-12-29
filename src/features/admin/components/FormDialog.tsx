import { useId } from "react";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { refusalText } from "../lib/refusal";

interface FormDialogProps {
	title: string;
	intro?: string;
	submitLabel: string;
	/** For a dialog about cancelling something, where "Cancel" says too little. */
	closeLabel?: string;
	/** Something can't be taken back: the button says so. */
	danger?: boolean;
	isPending: boolean;
	/** Null while nothing has failed. */
	error: Error | null;
	/** What to say about `error` where the usual text doesn't fit. */
	errorText?: React.ReactNode;
	onSubmit: () => void;
	onClose: () => void;
	children?: React.ReactNode;
}

/** One form in a dialog. It stays open, with what was typed, until the change is made or it's closed. */
export function FormDialog({
	title,
	intro,
	submitLabel,
	closeLabel,
	danger,
	isPending,
	error,
	errorText,
	onSubmit,
	onClose,
	children,
}: FormDialogProps) {
	const introId = useId();
	return (
		<Dialog open onOpenChange={(open) => !open && !isPending && onClose()}>
			<DialogContent
				className="max-h-[calc(100svh-2rem)] overflow-y-auto border-border bg-night-soft"
				aria-describedby={intro ? introId : undefined}
				// A click next to the form mustn't cost what was typed
				onInteractOutside={(event) => event.preventDefault()}
			>
				<DialogHeader>
					<DialogTitle className="font-display text-2xl text-moon">
						{title}
					</DialogTitle>
					{intro && (
						<DialogDescription id={introId} className="text-moon-dim">
							{intro}
						</DialogDescription>
					)}
				</DialogHeader>
				<form
					className="flex flex-col gap-5"
					aria-busy={isPending}
					onSubmit={(event) => {
						event.preventDefault();
						onSubmit();
					}}
				>
					{children}
					{error && <Notice>{errorText ?? refusalText(error)}</Notice>}
					<div className="flex flex-wrap gap-3">
						<Button
							type="submit"
							variant={danger ? "destructive" : "default"}
							disabled={isPending}
						>
							{submitLabel}
						</Button>
						<Button
							type="button"
							variant="secondary"
							disabled={isPending}
							onClick={onClose}
						>
							{closeLabel ?? m.admin_cancel()}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
