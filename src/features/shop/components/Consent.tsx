import { m } from "#/paraglide/messages";
import { localizeHref } from "#/paraglide/runtime";

/** The terms, never ticked beforehand. The privacy policy only informs: nobody has to agree to it. */
export function Consent() {
	return (
		<div className="flex flex-col gap-3 text-sm">
			<label className="flex items-start gap-3 text-moon">
				<input
					type="checkbox"
					required
					className="mt-0.5 size-4 shrink-0 accent-glow"
				/>
				<span>
					{m.shop_terms_accept()}{" "}
					<a
						href={localizeHref("/ticketbedingungen")}
						target="_blank"
						rel="noopener"
					>
						{m.footer_ticketbedingungen()}
					</a>
					.
				</span>
			</label>
			<p className="m-0 text-moon-dim">
				{m.shop_privacy()}{" "}
				<a href={localizeHref("/datenschutz")} target="_blank" rel="noopener">
					{m.legal_datenschutz_title()}
				</a>
				.
			</p>
		</div>
	);
}
