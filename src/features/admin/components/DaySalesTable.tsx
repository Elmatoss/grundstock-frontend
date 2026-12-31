import { useState } from "react";
import { Button } from "#/components/ui/button";
import { formatCents } from "#/features/order/lib/format";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { formatWeekday } from "../lib/moment";
import type { SalesDay } from "../lib/salesDays";
import { AdminTable } from "./AdminTable";
import { SalesSection } from "./SalesSection";
import { ShareBar } from "./ShareBar";

const NEWEST = 30;

/** "3 × Festivalticket" for each product with any; null for none. */
function countList(
	products: SalesDay["products"],
	field: "sold" | "refunded",
): React.ReactNode {
	const counted = products.filter((product) => product[field] > 0);
	if (counted.length === 0) return null;
	return (
		<ul className="m-0 list-none p-0 text-moon">
			{counted.map((product) => (
				<li key={product.id}>
					{m.shop_summary_line({
						count: product[field],
						name: localized(product.name),
					})}
				</li>
			))}
		</ul>
	);
}

/** What each day's orders brought in, and what became of it since (D93). The bars go by the best day. */
export function DaySalesTable({ days }: { days: readonly SalesDay[] }) {
	const [isAll, setIsAll] = useState(false);
	const best = Math.max(0, ...days.map(({ revenueCents }) => revenueCents));

	return (
		<SalesSection
			title={m.admin_sales_days()}
			intro={m.admin_sales_days_intro()}
		>
			<AdminTable
				label={m.admin_sales_days()}
				columns={[
					m.admin_sales_day(),
					m.admin_sold(),
					m.admin_sales_revenue(),
					m.admin_sales_refunded(),
				]}
				empty={m.admin_sales_days_empty()}
				isEmpty={days.length === 0}
			>
				{(isAll ? days : days.slice(0, NEWEST)).map((day) => {
					const refunded = countList(day.products, "refunded");
					return (
						<tr key={day.date} className="align-top">
							<td className="whitespace-nowrap text-moon">
								{formatWeekday(day.date)}
							</td>
							<td className="text-moon-dim">
								{countList(day.products, "sold") ?? "0"}
							</td>
							<td className="min-w-36">
								<p className="mt-0 mb-1 text-moon">
									{formatCents(day.revenueCents)}
								</p>
								<ShareBar whole={best} filled={day.revenueCents} />
							</td>
							<td className="text-moon-dim">
								{refunded ? (
									<>
										{refunded}
										<p className="mt-1 mb-0">
											{formatCents(day.refundedCents)}
										</p>
									</>
								) : (
									"—"
								)}
							</td>
						</tr>
					);
				})}
			</AdminTable>
			{days.length > NEWEST && (
				<Button
					variant="secondary"
					size="sm"
					className="self-start"
					onClick={() => setIsAll(!isAll)}
				>
					{isAll
						? m.admin_sales_days_newest({ count: NEWEST })
						: m.admin_sales_days_all({ count: days.length })}
				</Button>
			)}
		</SalesSection>
	);
}
