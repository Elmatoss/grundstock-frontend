import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import type { Shop } from "../hooks/useShop";

/** Who orders: the account, or a guest's details. */
export function Buyer({ shop }: { shop: Shop }) {
	const { account, guest, marks, changeGuest } = shop;
	const errorOf = (field: keyof typeof guest) =>
		marks.has(`buyer.${field}`) ? m.shop_field_invalid() : undefined;

	return (
		<section className="flex flex-col gap-4">
			<h2 className="m-0 font-display text-2xl text-moon">
				{m.shop_buyer_title()}
			</h2>
			{account === undefined &&
				(shop.accountFailed ? (
					<Notice className="flex flex-wrap items-center justify-between gap-3">
						{m.error_network()}
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={shop.retryAccount}
						>
							{m.shop_retry()}
						</Button>
					</Notice>
				) : (
					<p className="m-0 text-moon-dim">{m.state_loading()}</p>
				))}
			{account && (
				<p className="m-0 text-moon">
					{m.shop_buyer_account({
						name: `${account.firstName} ${account.lastName}`,
						email: account.email,
					})}
				</p>
			)}
			{account === null && (
				<div className="grid gap-4 sm:grid-cols-2">
					<Field
						label={m.field_first_name()}
						autoComplete="given-name"
						maxLength={100}
						required
						value={guest.firstName}
						error={errorOf("firstName")}
						onChange={({ target }) => changeGuest({ firstName: target.value })}
					/>
					<Field
						label={m.field_last_name()}
						autoComplete="family-name"
						maxLength={100}
						required
						value={guest.lastName}
						error={errorOf("lastName")}
						onChange={({ target }) => changeGuest({ lastName: target.value })}
					/>
					<div className="sm:col-span-2">
						<Field
							label={m.field_email()}
							type="email"
							autoComplete="email"
							maxLength={254}
							required
							hint={m.shop_buyer_email_hint()}
							value={guest.email}
							error={errorOf("email")}
							onChange={({ target }) => changeGuest({ email: target.value })}
						/>
					</div>
				</div>
			)}
		</section>
	);
}
