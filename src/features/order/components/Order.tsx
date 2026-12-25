import { Link } from "@tanstack/react-router";
import { LogoMark } from "#/components/LogoMark";
import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Notice } from "#/features/account/components/Notice";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { useOrder } from "../hooks/useOrder";
import { formatCents } from "../lib/format";
import { VIEW_TEXT } from "../lib/viewText";
import type { OrderAccess } from "../types";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { OrderContact } from "./OrderContact";
import { OrderFacts } from "./OrderFacts";
import { OrderNotFound } from "./OrderNotFound";
import { PayButton } from "./PayButton";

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

	const checkAgainButton = hasStopped && (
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
					{checkAgainButton}
				</div>
			</AuthCard>
		);
	}

	const { title, text } = VIEW_TEXT[view.kind];
	const amount = formatCents(order.refund?.amountCents ?? 0);
	const showsClickError =
		clickError !== null && (view.cancel || view.kind === "payment_processing");

	const canOnlyWait = view.live && !view.pay && !view.orderAgain && !hasStopped;

	return (
		<AuthCard
			title={title()}
			intro={<output>{text({ amount })}</output>}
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
				{showsClickError && (
					<Notice>
						{isApiError(clickError, "BAD_GATEWAY")
							? m.order_error_payment_service()
							: errorMessage(clickError)}
					</Notice>
				)}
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
				{checkAgainButton}
				{view.pay && (
					<PayButton
						kind={view.pay}
						checkoutUrl={checkoutUrl}
						isPaying={isPaying}
						disabled={isBusy}
						onPay={startPayment}
					/>
				)}
				{view.cancel && (
					<CancelOrderDialog
						isCancelling={isCancelling}
						disabled={isBusy}
						onConfirm={cancelOrder}
					/>
				)}
				{view.orderAgain && (
					<Link to="/tickets" className="btn btn-primary no-underline">
						{m.order_again()}
					</Link>
				)}
			</div>
		</AuthCard>
	);
}
