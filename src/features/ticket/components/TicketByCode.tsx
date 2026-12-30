import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { useSendOnce } from "#/features/admin/hooks/useSendOnce";
import { formatMoment } from "#/features/admin/lib/moment";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import {
	lookupTicketMutationOptions,
	renameHolderMutationOptions,
} from "../api/ticket";
import type { HolderNames, ManagedTicket, TicketAccess } from "../types";
import { RenameHolderDialog } from "./RenameHolderDialog";
import { TicketCodeForm } from "./TicketCodeForm";
import { TicketView } from "./TicketView";

interface Found {
	access: TicketAccess;
	ticket: ManagedTicket;
	/** This device's clock. */
	checkedAt: string;
	isRenamed: boolean;
}

/**
 * A ticket opened with its code and its holder's address. Both stay in this component: not in the address,
 * the cache's keys or the browser's storage. Nothing is asked again by itself, since each time is a try.
 */
export function TicketByCode() {
	const lookup = useSendOnce(lookupTicketMutationOptions);
	const rename = useSendOnce(renameHolderMutationOptions);
	const [found, setFound] = useState<Found | null>(null);
	const [isRenaming, setIsRenaming] = useState(false);

	const look = (access: TicketAccess) => {
		rename.reset();
		lookup.send(access, {
			onSuccess: (ticket) =>
				setFound({
					access,
					ticket,
					checkedAt: new Date().toISOString(),
					isRenamed: false,
				}),
			// Its QR code is dead, too
			onError: (error) => {
				if (isApiError(error, "NOT_FOUND")) setFound(null);
			},
		});
	};

	if (!found) {
		return (
			<TicketCodeForm
				initial={lookup.variables}
				isPending={lookup.isPending}
				error={rename.error ?? lookup.error}
				onSubmit={look}
			/>
		);
	}

	const { access, ticket, checkedAt, isRenamed } = found;
	const isBusy = lookup.isPending || rename.isPending;

	const sendNames = (names: HolderNames) =>
		rename.send(
			{ ...access, ...names },
			{
				onSuccess: () => {
					setFound({
						...found,
						ticket: { ...ticket, holder: names },
						isRenamed: true,
					});
					setIsRenaming(false);
				},
				onError: (error) => {
					const isGone = isApiError(error, "NOT_FOUND");
					if (!isGone && !isApiError(error, "CONFLICT")) return;
					setFound(
						isGone
							? null
							: {
									...found,
									ticket: { ...ticket, status: "cancelled" },
									isRenamed: false,
								},
					);
					setIsRenaming(false);
				},
			},
		);

	const startOver = () => {
		lookup.reset();
		rename.reset();
		setFound(null);
	};

	return (
		<>
			<TicketView ticket={ticket}>
				{isRenamed && (
					<Notice tone="success">{m.ticket_change_done_name()}</Notice>
				)}
				{lookup.error && (
					<output className="text-sm text-moon-dim">
						{m.ticket_error_stale()} {errorMessage(lookup.error)}
					</output>
				)}
				<p className="m-0 text-sm text-moon-dim">
					{m.ticket_code_checked({ time: formatMoment(checkedAt) })}
				</p>
				<div className="flex flex-wrap gap-3">
					{ticket.status === "valid" && (
						<Button
							variant="outline"
							disabled={isBusy}
							onClick={() => {
								rename.reset();
								setIsRenaming(true);
							}}
						>
							{m.ticket_rename()}
						</Button>
					)}
					<Button
						variant="outline"
						disabled={isBusy}
						onClick={() => look(access)}
					>
						{m.ticket_code_check_again()}
					</Button>
					<Button variant="ghost" disabled={isBusy} onClick={startOver}>
						{m.ticket_code_other()}
					</Button>
				</div>
			</TicketView>
			{isRenaming && (
				<RenameHolderDialog
					holder={ticket.holder}
					rename={rename}
					onSend={sendNames}
					onClose={() => setIsRenaming(false)}
				/>
			)}
		</>
	);
}
