import { getRouteApi } from "@tanstack/react-router";
import { Invitation } from "./Invitation";
import { InvitationNotFound } from "./InvitationNotFound";

const route = getRouteApi("/tickets_/einladung");

/** An invitation as its mailed link shows it, whoever is signed in. */
export function InvitationPage() {
	const { token } = route.useSearch();

	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-md">
				{token ? (
					<Invitation key={token} token={token} />
				) : (
					<InvitationNotFound />
				)}
			</div>
		</main>
	);
}
