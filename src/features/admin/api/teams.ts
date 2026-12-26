import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { adminKeys, readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, showSaved, withUntouched } from "./lists";

/** A Gewerk. */
export type Team = Schemas["TeamDto"];
type TeamBody = Schemas["TeamUpdateDto"];

export const teamKeys = {
	all: [...adminKeys.all, "teams"] as const,
	list: [...adminKeys.all, "teams", "list"] as const,
};

async function listTeams() {
	return unwrap(await api.GET("/team", { signal: readTimeout() }));
}

/** Every Gewerk, archived ones too, by slug. */
export const teamListQueryOptions = queryOptions({
	queryKey: teamKeys.list,
	queryFn: listTeams,
});

function bodyOf({ slug, name, description, archivedAt }: Team): TeamBody {
	return { slug, name, description, archived: archivedAt !== null };
}

/** Creates a Gewerk, or changes `team`, which is as the form opened with it. */
export const saveTeamMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...teamKeys.all, "save"],
	mutationFn: async (
		{ team, body }: { team: Team | null; body: TeamBody },
		{ client },
	) => {
		if (team) {
			const teams = await askFirst(client, teamKeys.list, listTeams);
			const current = teams.find(({ id }) => id === team.id) ?? team;
			return unwrap(
				await api.PUT("/team/{id}", {
					params: { path: { id: team.id } },
					body: withUntouched(body, team, current, bodyOf),
					signal: writeTimeout(),
				}),
			);
		}
		const { archived: _, ...created } = body;
		return unwrap(
			await api.POST("/team", { body: created, signal: writeTimeout() }),
		);
	},
	onSuccess: (saved, _variables, _result, { client }) =>
		showSaved(client, teamKeys.list, saved),
	// After a failure as well, and not awaited: see editions.ts. The shop groups its shifts by Gewerk.
	onSettled: (_data, _error, _variables, _result, { client }) => {
		void client.invalidateQueries({ queryKey: teamKeys.all });
		void client.invalidateQueries({ queryKey: shopKeys.all });
	},
});
