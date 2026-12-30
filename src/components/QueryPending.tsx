import {
	type QueryKey,
	type UseQueryResult,
	useQueryClient,
} from "@tanstack/react-query";
import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";

interface QueryPendingProps {
	query: Pick<UseQueryResult, "error" | "failureReason" | "isPaused">;
	queryKey: QueryKey;
}

/** Stands in for what hasn't loaded yet. */
export function QueryPending({ query, queryKey }: QueryPendingProps) {
	const client = useQueryClient();
	// Said after the first failure: trying again by itself can take a minute
	const problem = query.error ?? query.failureReason;

	if (!problem && !query.isPaused) {
		return <p className="m-0 text-moon-dim">{m.state_loading()}</p>;
	}
	return (
		<div className="flex flex-col gap-5">
			<Notice>{problem ? errorMessage(problem) : m.error_network()}</Notice>
			<Button
				variant="outline"
				// refetch() would only wait for the request under way, which may hang
				onClick={() => void client.resetQueries({ queryKey })}
			>
				{m.ticket_retry()}
			</Button>
		</div>
	);
}
