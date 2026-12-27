import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Notice } from "#/features/account/components/Notice";
import { m } from "#/paraglide/messages";
import { undeliveredMailsQueryOptions } from "../api/mails";
import { AdminHeading } from "./AdminHeading";
import { MailTable } from "./MailTable";
import { Pager } from "./Pager";

const route = getRouteApi("/_protected/_admin/admin/mails");

/** The mails that didn't arrive, of all orders and accounts. */
export function MailsPage() {
	const { offset } = route.useSearch();
	const navigate = route.useNavigate();
	const {
		data: { data: mails, meta },
		isRefetchError,
		failureCount,
		isPaused,
	} = useSuspenseQuery(undeliveredMailsQueryOptions(offset));

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading
				title={m.admin_mails_title()}
				intro={m.admin_mails_intro()}
			/>
			{(isRefetchError || failureCount > 0 || isPaused) && (
				<Notice>{m.admin_stale()}</Notice>
			)}
			<MailTable
				mails={mails}
				empty={
					// Mails go after 90 days, so a page can be empty with others before it
					meta.totalCount > 0
						? m.admin_mails_page_empty()
						: m.admin_mails_empty()
				}
			/>
			<Pager
				meta={meta}
				count={mails.length}
				onTurn={(next) => navigate({ search: { offset: next || undefined } })}
			/>
		</main>
	);
}
