import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Shop } from "../hooks/useShop";
import { localized } from "../lib/format";
import { countPicks, shiftsFor } from "../lib/shifts";
import type { CartHolder } from "../types";
import { HolderFields } from "./HolderFields";
import { LineNotice } from "./LineNotice";
import { ShiftSelect } from "./ShiftSelect";

/** Who each ticket and seat is for, and their shifts. */
export function Holders({ shop }: { shop: Shop }) {
	const { cart, marks, problems, refusal, shifts, withoutPlace } = shop;
	const picks = countPicks(cart, withoutPlace);

	const shiftError = ({ id }: CartHolder) => {
		if (withoutPlace.has(id)) return m.shop_shift_taken();
		if (!marks.has(`holder.${id}.shiftId`)) return undefined;
		return isApiError(refusal, "SOLD_OUT")
			? m.shop_shift_taken()
			: m.shop_shift_invalid();
	};

	return (
		<section className="flex flex-col gap-5">
			<h2 className="m-0 font-display text-2xl text-moon">
				{m.shop_holders_title()}
			</h2>
			{shop.shiftsFailed && (
				<Notice className="flex flex-wrap items-center justify-between gap-3">
					{m.shop_shifts_error()}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={shop.reload}
					>
						{m.shop_retry()}
					</Button>
				</Notice>
			)}
			{cart.lines.map(({ product, holders }) => (
				<div key={product.id} className="flex flex-col gap-4">
					<LineNotice
						name={localized(product.name)}
						quantity={holders.length}
						problem={problems.get(product.id)}
						isRefused={marks.has(`line.${product.id}`)}
						refusal={refusal}
						onRemove={() => shop.removeAll(product.id)}
					/>
					{holders.map((holder, index) => (
						<HolderFields
							key={holder.id}
							productName={localized(product.name)}
							number={index + 1}
							holder={holder}
							buyer={shop.buyer}
							marks={marks}
							onChange={(change) => shop.changeHolder(holder.id, change)}
							onRemove={() => shop.removeHolder(product.id, holder.id)}
						>
							{product.shiftRequirement !== "none" && (
								<ShiftSelect
									teams={shiftsFor(product, shifts)}
									value={withoutPlace.has(holder.id) ? "" : holder.shiftId}
									picks={picks}
									error={shiftError(holder)}
									onPick={(shiftId) =>
										shop.changeHolder(holder.id, { shiftId })
									}
								/>
							)}
						</HolderFields>
					))}
				</div>
			))}
		</section>
	);
}
