import { ComingSoon } from "#/components/ComingSoon";
import { HAS_TICKETS, TicketsLink } from "#/components/TicketsLink";
import { useFestival } from "#/features/festival/hooks/useFestival";
import { shuttles } from "#/lib/site";
import { m } from "#/paraglide/messages";
import { Card } from "./Card";

// Keyed by the actual shuttle days so a new entry in site.ts can't render
// before its label exists
const dayLabel: Record<(typeof shuttles)[number]["day"], () => string> = {
	Do: m.day_do,
	Fr: m.day_fr,
	So: m.day_so,
};

export function ShuttleTables() {
	const { isOver } = useFestival();
	const outbound = shuttles.filter((s) => s.direction === "hin");
	const inbound = shuttles.filter((s) => s.direction === "zurueck");

	if (shuttles.length === 0) return <ComingSoon />;

	return (
		<div className="grid gap-4 sm:grid-cols-2">
			<Card title={m.shuttle_hin()}>
				<ul className="m-0 list-none space-y-1 p-0">
					{outbound.map((s) => (
						<li key={s.day} className="flex justify-between gap-4">
							<span>{dayLabel[s.day]()}</span>
							<span className="text-moon tabular-nums">
								{s.times.join(" · ")}
							</span>
						</li>
					))}
				</ul>
			</Card>
			<Card title={m.shuttle_zurueck()}>
				<ul className="m-0 list-none space-y-1 p-0">
					{inbound.map((s) => (
						<li key={s.day} className="flex justify-between gap-4">
							<span>{dayLabel[s.day]()}</span>
							<span className="text-moon tabular-nums">
								{s.times.join(" · ")}
							</span>
						</li>
					))}
				</ul>
				{/* Shuttle tickets are sold in the festival's shop, so this link is
				    only meaningful while there is a festival to buy for — see Hero */}
				{!isOver && HAS_TICKETS && (
					<TicketsLink className="mt-4 inline-block text-sm font-semibold">
						{m.cta_tickets()} →
					</TicketsLink>
				)}
			</Card>
		</div>
	);
}
