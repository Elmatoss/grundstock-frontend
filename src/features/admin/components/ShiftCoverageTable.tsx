import { m } from "#/paraglide/messages";
import type { ShiftCoverage } from "../api/products";
import { REQUIREMENT_LABELS } from "../lib/labels";
import { AdminTable } from "./AdminTable";

/** Too few places sell the tickets out early. Without a limit, the places are the only one. */
function resultText({ ticketsLeft, freePlaces }: ShiftCoverage) {
	if (ticketsLeft === null) return m.admin_coverage_no_limit();
	const missing = ticketsLeft - freePlaces;
	return missing > 0
		? m.admin_coverage_missing({ count: missing })
		: m.admin_coverage_enough();
}

export function ShiftCoverageTable({
	coverage,
}: {
	coverage: readonly ShiftCoverage[];
}) {
	return (
		<section className="flex flex-col gap-4">
			<div>
				<h2 className="m-0 font-display text-2xl font-normal text-moon">
					{m.admin_coverage_title()}
				</h2>
				<p className="mt-2 mb-0 text-sm text-moon-dim">
					{m.admin_coverage_intro()}
				</p>
			</div>
			<AdminTable
				label={m.admin_coverage_title()}
				columns={[
					m.admin_requirement(),
					m.admin_coverage_tickets(),
					m.admin_coverage_places(),
					m.admin_coverage_result(),
				]}
				empty=""
				isEmpty={false}
			>
				{coverage.map((share) => (
					<tr key={share.requirement}>
						<td className="text-moon">
							{REQUIREMENT_LABELS[share.requirement]()}
						</td>
						<td className="text-moon-dim">
							{share.ticketsLeft ?? m.admin_no_limit()}
						</td>
						<td className="text-moon-dim">{share.freePlaces}</td>
						<td className="text-moon">{resultText(share)}</td>
					</tr>
				))}
			</AdminTable>
		</section>
	);
}
