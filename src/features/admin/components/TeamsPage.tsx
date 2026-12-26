import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { localized } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { ownCopy } from "../api/lists";
import { type Team, teamListQueryOptions } from "../api/teams";
import { AdminHeading } from "./AdminHeading";
import { AdminTable } from "./AdminTable";
import { TeamDialog } from "./TeamDialog";

export function TeamsPage() {
	const { data: teams } = useSuspenseQuery(teamListQueryOptions);
	const [dialog, setDialog] = useState<{ team: Team | null } | null>(null);
	const sorted = [
		...teams.filter(({ archivedAt }) => archivedAt === null),
		...teams.filter(({ archivedAt }) => archivedAt !== null),
	];

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={m.admin_tab_teams()} intro={m.admin_teams_intro()}>
				<Button onClick={() => setDialog({ team: null })}>
					{m.admin_team_new()}
				</Button>
			</AdminHeading>
			<AdminTable
				label={m.admin_tab_teams()}
				columns={[
					m.field_name(),
					m.admin_slug(),
					m.admin_description(),
					m.admin_col_status(),
					m.admin_col_actions(),
				]}
				empty={m.admin_teams_empty()}
				isEmpty={sorted.length === 0}
			>
				{sorted.map((team) => (
					<tr key={team.id}>
						<td className="text-moon">{localized(team.name)}</td>
						<td className="text-moon-dim">{team.slug}</td>
						<td className="text-moon-dim">
							{team.description && localized(team.description)}
						</td>
						<td className="text-moon-dim">
							{team.archivedAt ? m.admin_archived() : m.admin_active()}
						</td>
						<td>
							<Button
								variant="secondary"
								size="sm"
								aria-label={m.admin_edit_item({ name: localized(team.name) })}
								onClick={() => setDialog({ team: ownCopy(team) })}
							>
								{m.admin_edit()}
							</Button>
						</td>
					</tr>
				))}
			</AdminTable>
			{dialog && (
				<TeamDialog team={dialog.team} onClose={() => setDialog(null)} />
			)}
		</main>
	);
}
