import { useSuspenseQuery } from "@tanstack/react-query";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import { salesQueryOptions } from "../api/sales";
import { toBerlin } from "../lib/berlinTime";
import { salesDays } from "../lib/salesDays";
import { AdminHeading } from "./AdminHeading";
import { DaySalesTable } from "./DaySalesTable";
import { EditionSelect } from "./EditionSelect";
import { ProductSalesTable } from "./ProductSalesTable";
import { SalesTotals } from "./SalesTotals";

interface EditionSalesProps {
	edition: Edition;
	editions: readonly Edition[];
	onPickYear: (year: number) => void;
}

/** What an edition has sold, brought in and holds. */
export function EditionSales({
	edition,
	editions,
	onPickYear,
}: EditionSalesProps) {
	const {
		data: sales,
		dataUpdatedAt,
		isRefetchError,
		failureCount,
		isPaused,
	} = useSuspenseQuery(salesQueryOptions(edition.id));

	// The role is gone, or somebody without it has signed in
	if (!sales) {
		return (
			<main className="flex flex-col gap-8">
				<AdminHeading
					title={m.admin_tab_sales()}
					intro={m.admin_sales_intro()}
				/>
				<Notice>{m.error_forbidden()}</Notice>
			</main>
		);
	}

	// Of days after the last answer nobody knows yet whether something was sold
	const loadedOn = toBerlin(dataUpdatedAt).date;
	const endsOn = toBerlin(edition.endsAt).date;
	const days = salesDays(sales.products, loadedOn < endsOn ? loadedOn : endsOn);

	return (
		<main className="flex flex-col gap-10">
			<AdminHeading title={m.admin_tab_sales()} intro={m.admin_sales_intro()}>
				<EditionSelect
					editions={editions}
					value={edition}
					onPick={onPickYear}
				/>
			</AdminHeading>
			{(isRefetchError || failureCount > 0 || isPaused) && (
				<Notice>{m.admin_stale()}</Notice>
			)}
			<SalesTotals sales={sales} />
			<ProductSalesTable products={sales.products} />
			<DaySalesTable days={days} />
		</main>
	);
}
