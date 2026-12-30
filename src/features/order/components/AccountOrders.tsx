import { useQuery } from "@tanstack/react-query";
import { QueryPending } from "#/components/QueryPending";
import { QueryStale } from "#/components/QueryStale";
import { m } from "#/paraglide/messages";
import { accountOrdersQueryOptions } from "../api/accountOrders";
import { AccountOrderCard } from "./AccountOrderCard";

interface AccountOrdersProps {
	accountId: string;
}

export function AccountOrders({ accountId }: AccountOrdersProps) {
	const options = accountOrdersQueryOptions(accountId);
	const query = useQuery(options);
	const { data: orders, dataUpdatedAt } = query;

	if (!orders) {
		return <QueryPending query={query} queryKey={options.queryKey} />;
	}
	return (
		<>
			{orders.length === 0 && (
				<p className="m-0 text-moon-dim">{m.account_orders_empty()}</p>
			)}
			{orders.map((order) => (
				<AccountOrderCard
					key={order.reference}
					order={order}
					loadedAt={dataUpdatedAt}
				/>
			))}
			<QueryStale query={query} />
		</>
	);
}
