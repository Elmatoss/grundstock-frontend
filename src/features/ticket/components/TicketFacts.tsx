import { dateRangeLabel } from "#/features/festival/lib/festival";
import { formatShiftTime, localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { ManagedTicket } from "../types";

interface TicketFactsProps {
	ticket: ManagedTicket;
	/** More about the holder, as `dt` and `dd`. */
	children?: React.ReactNode;
}

export function TicketFacts({ ticket, children }: TicketFactsProps) {
	const { status, code, holder, product, shift, edition } = ticket;
	const isValid = status === "valid";

	return (
		<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
			<dt className="text-moon-dim">{m.ticket_holder()}</dt>
			<dd className="m-0 text-moon">
				{holder.firstName} {holder.lastName}
			</dd>
			{children}
			{!isValid && (
				<>
					<dt className="text-moon-dim">{m.ticket_product()}</dt>
					<dd className="m-0 text-moon">{localized(product.name)}</dd>
				</>
			)}
			{/* One that had started before the ticket was cancelled still comes with it */}
			{isValid && shift && (
				<>
					<dt className="text-moon-dim">{m.ticket_shift()}</dt>
					<dd className="m-0 text-moon">
						{localized(shift.teamName)}, {localized(shift.name)}
						<br />
						{formatShiftTime(shift)}
					</dd>
				</>
			)}
			<dt className="text-moon-dim">{m.ticket_festival()}</dt>
			<dd className="m-0 text-moon">
				{dateRangeLabel({ from: edition.startsAt, to: edition.endsAt })}
			</dd>
			{isValid && (
				<>
					<dt className="text-moon-dim">{m.ticket_code()}</dt>
					<dd className="m-0 font-mono text-moon">{code}</dd>
				</>
			)}
		</dl>
	);
}
