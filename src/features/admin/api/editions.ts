import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { adminKeys, readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, showSaved, withUntouched } from "./lists";

export type Edition = Schemas["EditionDto"];
type EditionBody = Schemas["EditionUpdateDto"];

export const editionKeys = {
	all: [...adminKeys.all, "editions"] as const,
	list: [...adminKeys.all, "editions", "list"] as const,
	shiftTypes: (id: string) => [...editionKeys.all, id, "shift-types"] as const,
	shifts: (id: string) => [...editionKeys.all, id, "shifts"] as const,
	products: (id: string) => [...editionKeys.all, id, "products"] as const,
	orders: (id: string) => [...editionKeys.all, id, "orders"] as const,
	invitations: (id: string) => [...editionKeys.all, id, "invitations"] as const,
	sales: (id: string) => [...editionKeys.all, id, "sales"] as const,
};

async function listEditions() {
	return unwrap(await api.GET("/edition", { signal: readTimeout() }));
}

/** Every edition, published or not. */
export const editionListQueryOptions = queryOptions({
	queryKey: editionKeys.list,
	queryFn: listEditions,
});

function bodyOf(edition: Edition): EditionBody {
	const { year, startsAt, endsAt, transferEndsAt } = edition;
	return { year, startsAt, endsAt, transferEndsAt };
}

// After a failure as well: the change may have been made, or the list was out of date. Not awaited, so
// that a slow list doesn't hold up the form.
function reload(client: QueryClient) {
	void client.invalidateQueries({ queryKey: editionKeys.list });
	void client.invalidateQueries({ queryKey: shopKeys.all });
}

/** Creates an edition, or changes `edition`, which is as the form opened with it. */
export const saveEditionMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "save"],
	mutationFn: async (
		{ edition, body }: { edition: Edition | null; body: EditionBody },
		{ client },
	) => {
		if (!edition) {
			return unwrap(
				await api.POST("/edition", { body, signal: writeTimeout() }),
			);
		}
		const editions = await askFirst(client, editionKeys.list, listEditions);
		const current = editions.find(({ id }) => id === edition.id) ?? edition;
		return unwrap(
			await api.PUT("/edition/{id}", {
				params: { path: { id: edition.id } },
				body: withUntouched(body, edition, current, bodyOf),
				signal: writeTimeout(),
			}),
		);
	},
	onSuccess: (saved, _variables, _result, { client }) =>
		showSaved(client, editionKeys.list, saved),
	onSettled: (_data, _error, _variables, _result, { client }) => reload(client),
});

export const publishEditionMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "publish"],
	mutationFn: async ({ id, published }: { id: string; published: boolean }) =>
		unwrap(
			await api.PUT("/edition/{id}/publication", {
				params: { path: { id } },
				body: { published },
				signal: writeTimeout(),
			}),
		),
	onSuccess: (saved, _variables, _result, { client }) =>
		showSaved(client, editionKeys.list, saved),
	onSettled: (_data, _error, _variables, _result, { client }) => reload(client),
});
