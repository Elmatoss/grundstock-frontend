import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";

interface QueryStaleProps {
	query: Pick<UseQueryResult, "error" | "isFetching" | "refetch">;
}

/** Below what's still shown although asking again has failed; nothing as long as it hasn't. */
export function QueryStale({
	query: { error, isFetching, refetch },
}: QueryStaleProps) {
	if (!error) return null;
	return (
		<div className="flex flex-col items-start gap-3">
			<output className="text-sm text-moon-dim">
				{m.ticket_error_stale()} {errorMessage(error)}
			</output>
			<Button
				variant="outline"
				size="sm"
				disabled={isFetching}
				onClick={() => void refetch()}
			>
				{m.ticket_retry()}
			</Button>
		</div>
	);
}
