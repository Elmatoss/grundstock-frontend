interface AdminTableProps {
	/** What the table lists, for screen readers. */
	label: string;
	columns: readonly string[];
	/** Shown instead of rows. */
	empty: string;
	isEmpty: boolean;
	children: React.ReactNode;
}

/** A plain table; its last column holds the buttons of each row. */
export function AdminTable({
	label,
	columns,
	empty,
	isEmpty,
	children,
}: AdminTableProps) {
	return (
		<div className="overflow-x-auto rounded-xs border border-border bg-night-soft/50">
			<table
				aria-label={label}
				className="w-full border-collapse text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_tbody_tr]:border-b [&_tbody_tr]:border-border [&_tbody_tr:last-child]:border-b-0"
			>
				<thead className="border-b border-border">
					<tr>
						{columns.map((column) => (
							<th
								key={column}
								scope="col"
								className="px-4 py-3 font-semibold text-moon-dim"
							>
								{column}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{isEmpty ? (
						<tr>
							<td
								colSpan={columns.length}
								className="text-center text-moon-dim"
							>
								{empty}
							</td>
						</tr>
					) : (
						children
					)}
				</tbody>
			</table>
		</div>
	);
}
