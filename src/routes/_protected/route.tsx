import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Navigate,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { PageError, PagePending } from "#/components/RouteStates";
import { accountQueryOptions } from "#/features/account/api/account";
import { requireAccount, safeRedirect } from "#/features/account/lib/guards";

// Signed-in pages. Not rendered on the server: the session cookie belongs to
// the API's host, so the server can't know who is signed in.
export const Route = createFileRoute("/_protected")({
	ssr: false,
	beforeLoad: async ({ context, location }) => ({
		account: await requireAccount(context.queryClient, location),
	}),
	pendingComponent: PagePending,
	errorComponent: PageError,
	component: ProtectedLayout,
});

function ProtectedLayout() {
	const { data: account } = useQuery(accountQueryOptions);
	const location = useLocation();
	// The session ended while the page was open (a 401 somewhere)
	if (account === null) {
		return (
			<Navigate
				to="/konto/anmelden"
				search={{ redirect: safeRedirect(location.href) }}
				replace
			/>
		);
	}
	return <Outlet />;
}
