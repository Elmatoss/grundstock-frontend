import { TicketByCode } from "./TicketByCode";

/** A ticket or shuttle seat whose link is lost, signed in or not. */
export function TicketCodePage() {
	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-md">
				<TicketByCode />
			</div>
		</main>
	);
}
