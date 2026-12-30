import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Notice } from "#/features/account/components/Notice";
import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import { editionListQueryOptions } from "../api/editions";
import { orderQueryOptions } from "../api/orders";
import { formatMoment } from "../lib/moment";
import { BackToOrders } from "./BackToOrders";
import { CancelTransfer } from "./CancelTransfer";
import { OrderBuyer } from "./OrderBuyer";
import { OrderHistory } from "./OrderHistory";
import { OrderInvitation } from "./OrderInvitation";
import { OrderLines } from "./OrderLines";
import { OrderMails } from "./OrderMails";
import { OrderPayments } from "./OrderPayments";
import { OrderStatus } from "./OrderStatus";
import { RecordPayment } from "./RecordPayment";

const route = getRouteApi("/_protected/_admin/admin/bestellungen/$orderId");

export function OrderDetailPage() {
	const { orderId } = route.useParams();
	const {
		data: order,
		isRefetchError,
		failureCount,
		isPaused,
	} = useSuspenseQuery(orderQueryOptions(orderId));
	const { data: editions } = useQuery(editionListQueryOptions);
	const edition = editions?.find(({ id }) => id === order.editionId);

	return (
		<main className="flex flex-col gap-10">
			<div className="flex flex-col gap-4">
				<BackToOrders year={edition?.year} />
				<h1 className="m-0 font-display text-4xl text-moon">
					{order.reference}
				</h1>
				<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm [&_dd]:m-0 [&_dt]:text-moon-dim">
					<dt>{m.admin_col_status()}</dt>
					<dd>
						<OrderStatus order={order} />
					</dd>
					<dt>{m.admin_order_total()}</dt>
					<dd className="text-moon">{formatCents(order.totalCents)}</dd>
					<dt>{m.admin_order_buyer()}</dt>
					<dd>
						<OrderBuyer buyer={order.buyer} />
					</dd>
					<dt>{m.admin_order_created()}</dt>
					<dd className="text-moon">{formatMoment(order.createdAt)}</dd>
				</dl>
				{/* From the first failed try on: the last one comes much later, and never offline */}
				{(isRefetchError || failureCount > 0 || isPaused) && (
					<Notice>{m.admin_stale()}</Notice>
				)}
				<RecordPayment key={order.id} order={order} />
				{order.invitationId === null ? (
					<CancelTransfer key={`cancel-${order.id}`} order={order} />
				) : (
					<OrderInvitation
						invitationId={order.invitationId}
						status={order.status}
						year={edition?.year}
					/>
				)}
			</div>

			<OrderLines lines={order.lines} />
			<OrderPayments order={order} />
			<OrderMails order={order} />
			<OrderHistory history={order.history} />
		</main>
	);
}
