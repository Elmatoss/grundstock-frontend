import { ORDER_STATUS_LABELS } from "#/features/admin/lib/labels";
import { formatMoment } from "#/features/admin/lib/moment";
import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { formatCents } from "../lib/format";
import type { AccountOrder } from "../types";
import { UnpaidNote } from "./UnpaidNote";

interface AccountOrderCardProps {
	order: AccountOrder;
	/** This device's clock when the order was loaded. */
	loadedAt: number;
}

export function AccountOrderCard({ order, loadedAt }: AccountOrderCardProps) {
	const { reference, status, createdAt, totalCents, lines } = order;

	return (
		<article
			aria-label={reference}
			className="inner-edge flex flex-col gap-5 rounded-xs border border-border bg-night-soft/50 p-6 sm:p-8"
		>
			<h2 className="m-0 font-mono text-lg font-normal text-moon">
				{reference}
			</h2>
			<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
				<dt className="text-moon-dim">{m.account_order_status()}</dt>
				<dd className="m-0 text-moon">{ORDER_STATUS_LABELS[status]()}</dd>
				<dt className="text-moon-dim">{m.account_order_placed()}</dt>
				<dd className="m-0 text-moon">{formatMoment(createdAt)}</dd>
				<dt className="text-moon-dim">{m.order_total()}</dt>
				<dd className="m-0 text-moon">{formatCents(totalCents)}</dd>
			</dl>
			<UnpaidNote order={order} loadedAt={loadedAt} />
			<ul className="m-0 flex list-none flex-col gap-4 p-0 text-sm">
				{lines.map((line, index) => (
					// A product whose tickets cross a price tier has two lines
					// biome-ignore lint/suspicious/noArrayIndexKey: see above
					<li key={index} className="flex flex-col gap-1">
						<span className="font-semibold text-moon">
							{line.holders.length} × {localized(line.productName)},{" "}
							{formatCents(line.unitPriceCents)}
						</span>
						{line.holders.map(
							({ firstName, lastName, email, shift, ticket }, index) => (
								// Holders have no id of their own, and neither their number nor their order changes
								// biome-ignore lint/suspicious/noArrayIndexKey: see above
								<span key={index} className="text-moon-dim">
									{[
										`${firstName} ${lastName}`,
										email,
										shift &&
											`${localized(shift.name)}, ${formatShiftTime(shift)}`,
										ticket?.status === "cancelled" &&
											m.ticket_cancelled_title(),
									]
										.filter(Boolean)
										.join(" · ")}
								</span>
							),
						)}
					</li>
				))}
			</ul>
		</article>
	);
}
