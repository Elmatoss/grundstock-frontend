import { Button } from "#/components/ui/button";
import { AltchaWidget } from "#/features/account/components/AltchaWidget";
import { m } from "#/paraglide/messages";
import type { Shop } from "../hooks/useShop";
import { countHolders, MAX_HOLDERS_PER_ORDER } from "../lib/cart";
import { refusalText } from "../lib/refusalText";
import { Buyer } from "./Buyer";
import { Consent } from "./Consent";
import { Holders } from "./Holders";
import { OrderNotices } from "./OrderNotices";
import { OrderSummary } from "./OrderSummary";

/** Everything after picking the tickets, down to the button right below the summary (§ 312j Abs. 2, 3 BGB). */
export function Checkout({ shop }: { shop: Shop }) {
	const onOrder = (event: React.MouseEvent<HTMLButtonElement>) => {
		if (event.currentTarget.form?.reportValidity()) shop.submit();
	};

	return (
		<>
			{countHolders(shop.cart) >= MAX_HOLDERS_PER_ORDER && (
				<p className="m-0 text-sm text-moon-dim">
					{m.shop_max_in_all({ max: MAX_HOLDERS_PER_ORDER })}
				</p>
			)}
			<Buyer shop={shop} />
			<Holders shop={shop} />
			<div className="flex flex-col gap-5">
				<Consent />
				<AltchaWidget
					key={shop.attempt}
					startsAtOnce
					onPayload={shop.setAltcha}
				/>
			</div>
			<OrderNotices
				refusal={shop.refusal}
				refusalText={refusalText}
				priceChange={shop.priceChange}
			/>
			<div className="flex flex-col gap-5">
				<OrderSummary
					summary={shop.summary}
					buyer={shop.buyer}
					shifts={shop.shifts}
				/>
				{/* Not a submit button: Enter in a field must not order */}
				<Button
					type="button"
					size="lg"
					disabled={!shop.canOrder}
					onClick={onOrder}
				>
					{shop.isOrdering ? m.shop_submitting() : m.shop_submit()}
				</Button>
				{shop.isReloading && (
					<p className="m-0 text-xs text-moon-dim">{m.shop_reloading()}</p>
				)}
				{!shop.isReloading && !shop.hasSolution && !shop.isOrdering && (
					<p className="m-0 text-xs text-moon-dim">
						{m.register_altcha_hint()}
					</p>
				)}
			</div>
		</>
	);
}
