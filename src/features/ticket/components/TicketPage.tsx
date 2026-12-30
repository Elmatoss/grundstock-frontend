import { getRouteApi } from "@tanstack/react-router";
import { Ticket } from "./Ticket";
import { TicketNotFound } from "./TicketNotFound";

const route = getRouteApi("/ticket");

/** A ticket or shuttle seat as its manage link shows it, signed in or not. */
export function TicketPage() {
	const { token } = route.useSearch();

	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-md">
				{/* What became of a change belongs to one link */}
				{token ? <Ticket key={token} token={token} /> : <TicketNotFound />}
			</div>
		</main>
	);
}
