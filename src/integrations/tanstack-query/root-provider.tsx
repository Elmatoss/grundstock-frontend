import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { forgetAccount } from "#/features/account/api/account";
import { isApiError } from "#/lib/api/errors";

export function getContext() {
	// UNAUTHENTICATED from any call means the session is gone (expired, or ended
	// on another device): forgetting it sends the signed-in pages to the login
	const onError = (error: unknown) => {
		if (isApiError(error, "UNAUTHENTICATED")) forgetAccount(queryClient);
	};
	const queryClient = new QueryClient({
		queryCache: new QueryCache({ onError }),
		mutationCache: new MutationCache({ onError }),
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
