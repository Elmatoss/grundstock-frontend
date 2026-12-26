import { formatCents } from "#/features/order/lib/format";
import { m } from "#/paraglide/messages";
import { formatRate, formatShiftTime, localized } from "../lib/format";
import type { Summary } from "../lib/pricing";
import { findShift, type ShiftsByRequirement, shiftsFor } from "../lib/shifts";
import type { BuyerName, CartHolder, ShopProduct } from "../types";

interface OrderSummaryProps {
	/** Null while something in the cart can't be ordered. */
	summary: Summary | null;
	buyer: BuyerName;
	shifts: ShiftsByRequirement;
}

/** What's ordered and what it costs. The total is the one the order expects. */
export function OrderSummary({ summary, buyer, shifts }: OrderSummaryProps) {
	const holderText = (product: ShopProduct, holder: CartHolder) => {
		const name =
			`${holder.firstName ?? buyer.firstName} ${holder.lastName ?? buyer.lastName}`.trim();
		const picked = findShift(shiftsFor(product, shifts), holder.shiftId);
		return [
			name || "–",
			picked &&
				`${localized(picked.team.name)}, ${localized(picked.type.name)}, ${formatShiftTime(picked.shift)}`,
		]
			.filter(Boolean)
			.join(" · ");
	};

	return (
		<section className="inner-edge flex flex-col gap-4 rounded-xs border border-glow/40 bg-night-soft/50 p-5">
			<h2 className="m-0 font-display text-2xl text-moon">
				{m.shop_summary_title()}
			</h2>
			{!summary && (
				<p className="m-0 text-moon-dim">{m.shop_summary_blocked()}</p>
			)}
			{summary && (
				<>
					<ul className="m-0 flex list-none flex-col gap-4 p-0">
						{summary.lines.map(({ product, priceCents, holders }) => (
							<li key={`${product.id}:${priceCents}`}>
								<div className="flex justify-between gap-4 text-moon">
									<span>
										{m.shop_summary_line({
											count: holders.length,
											name: localized(product.name),
										})}{" "}
										<span className="text-sm text-moon-dim">
											{m.shop_summary_each({ price: formatCents(priceCents) })}
										</span>
									</span>
									<span className="tabular-nums">
										{formatCents(priceCents * holders.length)}
									</span>
								</div>
								<ul className="m-0 list-none p-0 text-sm text-moon-dim">
									{holders.map((holder) => (
										<li key={holder.id}>{holderText(product, holder)}</li>
									))}
								</ul>
							</li>
						))}
					</ul>
					<dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-4 text-sm text-moon-dim">
						<dt className="text-lg font-semibold text-moon">
							{m.shop_summary_total()}
						</dt>
						<dd className="m-0 text-right text-lg font-semibold text-moon tabular-nums">
							{formatCents(summary.totalCents)}
						</dd>
						{summary.vat.map(({ rateBp, vatCents }) => (
							<div key={rateBp} className="contents">
								<dt>{m.shop_summary_vat({ rate: formatRate(rateBp) })}</dt>
								<dd className="m-0 text-right tabular-nums">
									{formatCents(vatCents)}
								</dd>
							</div>
						))}
					</dl>
					{summary.lines.some(({ product }) => product.kind === "ticket") && (
						<p className="m-0 text-sm text-moon-dim">
							{m.shop_summary_final()}
						</p>
					)}
					<p className="m-0 text-sm text-moon-dim">{m.shop_summary_next()}</p>
				</>
			)}
		</section>
	);
}
