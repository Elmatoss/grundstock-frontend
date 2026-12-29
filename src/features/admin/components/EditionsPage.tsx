import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { formatDateTime } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import { type Edition, editionListQueryOptions } from "../api/editions";
import { ownCopy } from "../api/lists";
import { AdminHeading } from "./AdminHeading";
import { AdminTable } from "./AdminTable";
import { EditionDialog } from "./EditionDialog";
import { PublishDialog } from "./PublishDialog";

type OpenDialog =
	| { kind: "edit"; edition: Edition | null }
	| { kind: "publish"; edition: Edition };

export function EditionsPage() {
	const { data: editions } = useSuspenseQuery(editionListQueryOptions);
	const [dialog, setDialog] = useState<OpenDialog | null>(null);
	const close = () => setDialog(null);

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading
				title={m.admin_tab_editions()}
				intro={m.admin_editions_intro()}
			>
				<Button onClick={() => setDialog({ kind: "edit", edition: null })}>
					{m.admin_edition_new()}
				</Button>
			</AdminHeading>
			<AdminTable
				label={m.admin_tab_editions()}
				columns={[
					m.admin_year(),
					m.admin_edition_start(),
					m.admin_edition_end(),
					m.admin_edition_transfer(),
					m.admin_col_status(),
					m.admin_col_actions(),
				]}
				empty={m.admin_editions_empty()}
				isEmpty={editions.length === 0}
			>
				{editions.map((edition) => (
					<tr key={edition.id}>
						<td className="text-moon">{edition.year}</td>
						<td className="text-moon-dim">
							{formatDateTime(edition.startsAt)}
						</td>
						<td className="text-moon-dim">{formatDateTime(edition.endsAt)}</td>
						<td className="text-moon-dim">
							{edition.transferEndsAt
								? formatDateTime(edition.transferEndsAt)
								: "—"}
						</td>
						<td className="text-moon-dim">
							{edition.publishedAt ? m.admin_published() : m.admin_hidden()}
						</td>
						<td>
							<div className="flex flex-wrap gap-2">
								<Button
									variant="secondary"
									size="sm"
									aria-label={m.admin_edit_item({ name: edition.year })}
									onClick={() =>
										setDialog({ kind: "edit", edition: ownCopy(edition) })
									}
								>
									{m.admin_edit()}
								</Button>
								<Button
									variant="secondary"
									size="sm"
									aria-label={
										edition.publishedAt
											? m.admin_hide_item({ name: edition.year })
											: m.admin_publish_item({ name: edition.year })
									}
									onClick={() => setDialog({ kind: "publish", edition })}
								>
									{edition.publishedAt ? m.admin_hide() : m.admin_publish()}
								</Button>
							</div>
						</td>
					</tr>
				))}
			</AdminTable>
			{dialog?.kind === "edit" && (
				<EditionDialog edition={dialog.edition} onClose={close} />
			)}
			{dialog?.kind === "publish" && (
				<PublishDialog edition={dialog.edition} onClose={close} />
			)}
		</main>
	);
}
