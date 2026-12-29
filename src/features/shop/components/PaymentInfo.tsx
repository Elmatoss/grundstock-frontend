import { m } from "#/paraglide/messages";
import { localizeHref } from "#/paraglide/runtime";

interface PaymentInfoProps {
	isSignedOut: boolean;
	hasTransfer: boolean;
}

/** At the shop's start, where the buyer has to learn how to pay and how the tickets come (§ 312j Abs. 1 BGB). */
export function PaymentInfo({ isSignedOut, hasTransfer }: PaymentInfoProps) {
	const loginHref = `${localizeHref("/konto/anmelden")}?${new URLSearchParams({
		redirect: "/tickets",
	})}`;
	return (
		<div className="flex flex-col gap-4">
			<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
				<dt className="text-moon-dim">{m.shop_payment()}</dt>
				<dd className="m-0 text-moon">
					{hasTransfer
						? m.shop_payment_methods()
						: m.shop_payment_methods_online()}
				</dd>
				<dt className="text-moon-dim">{m.shop_prices()}</dt>
				<dd className="m-0 text-moon">{m.shop_prices_text()}</dd>
				<dt className="text-moon-dim">{m.shop_delivery()}</dt>
				<dd className="m-0 text-moon">{m.shop_delivery_text()}</dd>
			</dl>
			{isSignedOut && (
				<p className="m-0 text-sm text-moon-dim">
					{m.shop_login_hint()} <a href={loginHref}>{m.nav_login()}</a>
				</p>
			)}
		</div>
	);
}
