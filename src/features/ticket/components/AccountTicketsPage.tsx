import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { accountQueryOptions } from "#/features/account/api/account";
import { AccountPageLayout } from "#/features/account/components/AccountPageLayout";
import { m } from "#/paraglide/messages";
import { AccountTickets } from "./AccountTickets";

export function AccountTicketsPage() {
	// The _protected layout has loaded it and redirects once it turns null
	const { data: account } = useQuery(accountQueryOptions);
	if (!account) return null;

	return (
		<AccountPageLayout title={m.account_tickets_title()}>
			{/* What was changed or opened belongs to one account */}
			<AccountTickets key={account.id} accountId={account.id} />
			<p className="m-0 text-sm text-moon-dim">
				{m.account_tickets_other_ways()}{" "}
				<Link to="/ticket/code">{m.ticket_to_code()}</Link>
			</p>
		</AccountPageLayout>
	);
}
