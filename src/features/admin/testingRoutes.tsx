import { QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { routeTree } from "#/routeTree.gen";

/** Opens an address with the real routes. Tests only; not from `testing.tsx`, which stands in for the router. */
export async function visit(path: string) {
	// Nothing is asked of the CMS
	vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
	// The shell is a whole document, which can't be rendered into one
	Object.assign(routeTree.options, { shellComponent: undefined });
	const { queryClient } = getContext();
	queryClient.setDefaultOptions({ queries: { retry: false } });
	const router = createRouter({
		routeTree,
		context: { queryClient },
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	await router.load();
	render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
	return router;
}
