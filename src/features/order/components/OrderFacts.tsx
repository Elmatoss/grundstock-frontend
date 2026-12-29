import { m } from "#/paraglide/messages";
import {
	formatCents,
	formatDay,
	formatTime,
	formatTimeLeft,
} from "../lib/format";
import { isTransferOpen } from "../lib/transfer";
import type { OrderStatus } from "../types";

interface OrderFactsProps {
	reference: string;
	order: OrderStatus;
	/** Whether the places are still held for the buyer to act on. */
	isHeld: boolean;
	/** Null while the server's clock isn't known. */
	msLeft: number | null;
}

export function OrderFacts({
	reference,
	order,
	isHeld,
	msLeft,
}: OrderFactsProps) {
	return (
		<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
			<dt className="text-moon-dim">{m.order_reference()}</dt>
			<dd className="m-0 text-moon">{reference}</dd>
			<dt className="text-moon-dim">{m.order_total()}</dt>
			<dd className="m-0 text-moon">{formatCents(order.totalCents)}</dd>
			{isTransferOpen(order) && order.transferDueDate && (
				<>
					<dt className="text-moon-dim">{m.order_transfer_by()}</dt>
					<dd className="m-0 text-moon">{formatDay(order.transferDueDate)}</dd>
				</>
			)}
			{/* A transfer's places are held for weeks: nothing to count down */}
			{isHeld && order.transferDueDate === null && (
				<>
					<dt className="text-moon-dim">{m.order_reserved_until()}</dt>
					<dd className="m-0 text-moon">
						{m.order_time({ time: formatTime(order.reservedUntil) })}
						{msLeft !== null && (
							<span role="timer" className="text-moon-dim tabular-nums">
								{" · "}
								{m.order_time_left({ left: formatTimeLeft(msLeft) })}
							</span>
						)}
					</dd>
				</>
			)}
		</dl>
	);
}
