import { Button } from "#/components/ui/button";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { AccountTicket } from "../types";
import { QrCode } from "./QrCode";
import { TicketFacts } from "./TicketFacts";

interface AccountTicketCardProps {
	ticket: AccountTicket;
	/** An address changed here gave it a new one. */
	isCodeNew: boolean;
	isCodeShown: boolean;
	onToggleCode: () => void;
	onChange: () => void;
}

export function AccountTicketCard({
	ticket,
	isCodeNew,
	isCodeShown,
	onToggleCode,
	onChange,
}: AccountTicketCardProps) {
	const { product, holder, status, code } = ticket;
	const name = localized(product.name);
	const isValid = status === "valid";

	return (
		<article
			aria-label={`${name}, ${holder.firstName} ${holder.lastName}`}
			className="inner-edge flex flex-col gap-5 rounded-xs border border-border bg-night-soft/50 p-6 sm:p-8"
		>
			<div>
				<h3 className="m-0 text-base font-semibold text-moon">{name}</h3>
				{!isValid && (
					<p className="mt-1 mb-0 text-sm text-moon-dim">
						{m.ticket_cancelled_text()}
					</p>
				)}
				{isCodeNew && (
					<p className="mt-1 mb-0 text-sm text-moon">
						{m.account_ticket_new_code()}
					</p>
				)}
			</div>
			{isValid && isCodeShown && (
				<>
					<div className="flex justify-center">
						<QrCode value={code} label={m.ticket_qr_label({ code })} />
					</div>
					<p className="m-0 text-sm text-moon-dim">
						{product.kind === "shuttle"
							? m.ticket_show_shuttle()
							: m.ticket_show()}{" "}
						{m.ticket_screenshot()}
					</p>
				</>
			)}
			<TicketFacts ticket={ticket}>
				<dt className="text-moon-dim">{m.field_email()}</dt>
				<dd className="m-0 break-all text-moon">
					{holder.email ?? m.account_ticket_no_email()}
				</dd>
			</TicketFacts>
			{isValid && (
				<div className="flex flex-wrap gap-3">
					<Button aria-expanded={isCodeShown} onClick={onToggleCode}>
						{isCodeShown ? m.account_ticket_hide() : m.account_ticket_show()}
					</Button>
					<Button variant="outline" onClick={onChange}>
						{m.ticket_change()}
					</Button>
				</div>
			)}
		</article>
	);
}
