import { useQuery } from "@tanstack/react-query";
import { accountQueryOptions } from "#/features/account/api/account";
import { AccountPageLayout } from "#/features/account/components/AccountPageLayout";
import { m } from "#/paraglide/messages";
import { AccountOrders } from "./AccountOrders";

export function AccountOrdersPage() {
	// The _protected layout has loaded it and redirects once it turns null
	const { data: account } = useQuery(accountQueryOptions);
	if (!account) return null;

	return (
		<AccountPageLayout title={m.account_orders_title()}>
			<AccountOrders key={account.id} accountId={account.id} />
		</AccountPageLayout>
	);
}
