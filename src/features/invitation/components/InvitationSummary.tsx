import { formatCents } from "#/features/order/lib/format";
import {
	formatRate,
	formatShiftTime,
	localized,
} from "#/features/shop/lib/format";
import { vatOf } from "#/features/shop/lib/pricing";
import { m } from "#/paraglide/messages";
import type { OpenInvitation } from "../types";

interface InvitationSummaryProps {
	invitation: OpenInvitation;
	priceCents: number;
}

/** What's ordered and what it costs. The total is the one the order expects. */
export function InvitationSummary({
	invitation: { firstName, lastName, product, shift },
	priceCents,
}: InvitationSummaryProps) {
	const isFree = priceCents === 0;

	return (
		<section className="flex flex-col gap-4 border-t border-border pt-5">
			<h2 className="m-0 font-display text-2xl text-moon">
				{m.shop_summary_title()}
			</h2>
			<div>
				<p className="m-0 text-moon">{localized(product.name)}</p>
				{product.description && (
					<p className="m-0 text-sm text-moon-dim">
						{localized(product.description)}
					</p>
				)}
			</div>
			<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
				<dt className="text-moon-dim">{m.ticket_holder()}</dt>
				<dd className="m-0 text-moon">
					{firstName} {lastName}
				</dd>
				{shift && (
					<>
						<dt className="text-moon-dim">{m.ticket_shift()}</dt>
						<dd className="m-0 text-moon">
							{localized(shift.name)}
							<br />
							{formatShiftTime(shift)}
						</dd>
					</>
				)}
			</dl>
			<dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-4 text-sm text-moon-dim">
				<dt className="text-lg font-semibold text-moon">
					{m.shop_summary_total()}
				</dt>
				<dd className="m-0 text-right text-lg font-semibold text-moon tabular-nums">
					{isFree ? m.invitation_free() : formatCents(priceCents)}
				</dd>
				{!isFree && (
					<>
						<dt>
							{m.shop_summary_vat({ rate: formatRate(product.vatRateBp) })}
						</dt>
						<dd className="m-0 text-right tabular-nums">
							{formatCents(vatOf(priceCents, product.vatRateBp))}
						</dd>
					</>
				)}
			</dl>
			{!isFree && (
				<>
					<p className="m-0 text-sm text-moon-dim">{m.shop_summary_final()}</p>
					<p className="m-0 text-sm text-moon-dim">
						{m.invitation_summary_next()}
					</p>
				</>
			)}
		</section>
	);
}
