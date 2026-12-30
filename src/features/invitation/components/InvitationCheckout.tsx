import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { Consent } from "#/features/shop/components/Consent";
import { OrderNotices } from "#/features/shop/components/OrderNotices";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import type { InvitationState } from "../hooks/useInvitation";
import { refusalText } from "../lib/refusalText";
import { transferText } from "../lib/transferText";
import type { OpenInvitation } from "../types";
import { InvitationSummary } from "./InvitationSummary";

interface InvitationCheckoutProps {
	invitation: OpenInvitation;
	priceCents: number;
	state: InvitationState;
}

/** Down to the button right below the summary (§ 312j Abs. 2, 3 BGB). */
export function InvitationCheckout({
	invitation,
	priceCents,
	state,
}: InvitationCheckoutProps) {
	const { isOrdering, isLoading, loadError, hadTransfer } = state;
	const { transferDueDate } = invitation;

	const onOrder = (event: React.MouseEvent<HTMLButtonElement>) => {
		if (event.currentTarget.form?.reportValidity()) state.submit();
	};
	const isFree = priceCents === 0;
	const submitLabel = isFree ? m.invitation_submit_free() : m.shop_submit();

	return (
		// No submit button in it: Enter must not order
		<form onSubmit={(event) => event.preventDefault()}>
			<fieldset
				disabled={isOrdering}
				aria-busy={isOrdering}
				className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0"
			>
				<Consent />
				{transferDueDate ? (
					<Notice>
						{transferText(transferDueDate, state.loadedAt)}{" "}
						{m.invitation_transfer_replaced()}
					</Notice>
				) : (
					!isFree && (
						<p className="m-0 text-sm text-moon-dim">
							{m.invitation_order_replaced()}
						</p>
					)
				)}
				<OrderNotices
					refusal={state.refusal}
					refusalText={(refusal) =>
						refusalText(refusal, { isFree, hadTransfer })
					}
					priceChange={state.priceChange}
				/>
				{loadError && !isLoading && (
					<div className="flex flex-col items-start gap-3">
						<Notice className="w-full">
							{m.invitation_error_stale()} {errorMessage(loadError)}
						</Notice>
						<Button variant="outline" size="sm" onClick={state.reload}>
							{m.invitation_check_again()}
						</Button>
					</div>
				)}
				<InvitationSummary invitation={invitation} priceCents={priceCents} />
				{/* Not a submit button: Enter must not order */}
				<Button
					type="button"
					size="lg"
					disabled={!state.canOrder}
					onClick={onOrder}
				>
					{isOrdering ? m.shop_submitting() : submitLabel}
				</Button>
				{isLoading && (
					<p className="m-0 text-xs text-moon-dim">
						{m.invitation_reloading()}
					</p>
				)}
			</fieldset>
		</form>
	);
}
