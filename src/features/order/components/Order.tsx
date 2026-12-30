import { Link } from "@tanstack/react-router";
import { LogoMark } from "#/components/LogoMark";
import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Notice } from "#/features/account/components/Notice";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { useOrder } from "../hooks/useOrder";
import { formatCents, formatDay } from "../lib/format";
import { viewText } from "../lib/viewText";
import type { OrderAccess } from "../types";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { OrderContact } from "./OrderContact";
import { OrderFacts } from "./OrderFacts";
import { OrderNotFound } from "./OrderNotFound";
import { PayButton } from "./PayButton";
import { PaymentChoice } from "./PaymentChoice";

interface OrderProps {
	access: OrderAccess;
}

export function Order({ access }: OrderProps) {
	const {
		order,
		view,
		msLeft,
		isUnknown,
		statusError,
		clickError,
		checkoutUrl,
		canTransfer,
		method,
		pickMethod,
		isPaying,
		isCancelling,
		isBusy,
		isChecking,
		hasStopped,
		startPayment,
		cancelOrder,
		checkAgain,
	} = useOrder(access);

	if (isUnknown) return <OrderNotFound />;

	const checkAgainButton = (
		<Button variant="outline" disabled={isChecking} onClick={checkAgain}>
			{m.order_check_again()}
		</Button>
	);

	if (!order || !view) {
		return (
			<AuthCard title={m.order_page_title()} footer={<OrderContact />}>
				<div className="flex flex-col gap-5">
					{statusError ? (
						<Notice>{errorMessage(statusError)}</Notice>
					) : (
						<p className="m-0 text-moon-dim">{m.state_loading()}</p>
					)}
					{hasStopped && checkAgainButton}
				</div>
			</AuthCard>
		);
	}

	const { title, text } = viewText(view.kind, order);
	const amount = formatCents(order.refund?.amountCents ?? 0);
	const date = order.transferDueDate ? formatDay(order.transferDueDate) : "";
	const showsClickError =
		clickError && (view.cancel || view.kind === "payment_processing");
	const canOnlyWait = view.live && !view.pay && !view.orderAgain && !hasStopped;

	return (
		<AuthCard
			title={title()}
			intro={<output>{text({ amount, date })}</output>}
			footer={<OrderContact />}
		>
			<div className="flex flex-col gap-5">
				{canOnlyWait && (
					<LogoMark className="h-14 animate-pulse self-center text-glow-soft" />
				)}
				<OrderFacts
					reference={access.reference}
					order={order}
					isHeld={view.cancel}
					msLeft={msLeft}
				/>
				{showsClickError && <Notice>{clickError}</Notice>}
				{statusError && (
					<Notice>
						{m.order_error_stale()} {errorMessage(statusError)}
					</Notice>
				)}
				{hasStopped && !statusError && (
					<p className="m-0 text-sm text-moon-dim">
						{m.order_checking_stopped()}
					</p>
				)}
				{hasStopped && checkAgainButton}
				{canTransfer && (
					<PaymentChoice
						method={method}
						disabled={isBusy}
						onPick={pickMethod}
					/>
				)}
				{view.pay && (
					<PayButton
						kind={view.pay}
						method={method}
						checkoutUrl={checkoutUrl}
						isPaying={isPaying}
						disabled={isBusy}
						onPay={startPayment}
					/>
				)}
				{view.checkable && !hasStopped && checkAgainButton}
				{view.kind === "transfer_waiting" && (
					<p className="m-0 text-sm text-moon-dim">
						{order.byInvitation
							? m.order_invitation_transfer_switch()
							: m.order_transfer_switch()}
					</p>
				)}
				{view.cancel && (
					<CancelOrderDialog
						order={order}
						isCancelling={isCancelling}
						disabled={isBusy}
						onConfirm={cancelOrder}
					/>
				)}
				{view.orderAgain &&
					(order.byInvitation ? (
						<p className="m-0 text-moon-dim">{m.order_invitation_again()}</p>
					) : (
						<Link to="/tickets" className="btn btn-primary no-underline">
							{m.order_again()}
						</Link>
					))}
			</div>
		</AuthCard>
	);
}
