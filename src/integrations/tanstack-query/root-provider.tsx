import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { accountKeys, forgetAccount } from "#/features/account/api/account";
import { isApiError } from "#/lib/api/errors";

export function getContext() {
	// UNAUTHENTICATED from any call means the session is gone (expired, or ended
	// on another device): forgetting it sends the signed-in pages to the login
	const onError = (error: unknown, isAccountQuery = false) => {
		if (isApiError(error, "UNAUTHENTICATED")) forgetAccount(queryClient);
		// Another admin may have changed the role: the guards go by the account as it is now
		if (isApiError(error, "FORBIDDEN") && !isAccountQuery) {
			void queryClient.invalidateQueries({ queryKey: accountKeys.session });
		}
	};
	const queryClient = new QueryClient({
		queryCache: new QueryCache({
			onError: (error, { queryKey }) =>
				onError(error, queryKey[0] === accountKeys.session[0]),
		}),
		mutationCache: new MutationCache({ onError: (error) => onError(error) }),
		defaultOptions: {
			queries: {
				// The API's 4xx answer the same the second time
				retry: (failureCount, error) =>
					failureCount < 3 && !(isApiError(error) && error.status < 500),
			},
		},
	});

	return {
		queryClient,
	};
}
