import { QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import { routeTree } from "#/routeTree.gen";

// Tests only; not from `testing.tsx`, which stands in for the router
async function load(path: string) {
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
	const app = (
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	);
	return { router, app };
}

/** Opens an address with the real routes. */
export async function visit(path: string) {
	const { router, app } = await load(path);
	render(app);
	return router;
}

/** An address's markup before any script has run, without the document around it. */
export async function serverHtml(path: string) {
	const { app } = await load(path);
	return renderToString(app);
}
