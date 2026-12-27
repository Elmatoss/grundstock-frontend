import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";

interface PagerProps {
	meta: { offset: number; limit: number; totalCount: number };
	/** How many rows this page has. */
	count: number;
	onTurn: (offset: number) => void;
}

/** Which rows of a list are shown, and the way to the ones before and after. */
export function Pager({
	meta: { offset, limit, totalCount },
	count,
	onTurn,
}: PagerProps) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-4 text-sm text-moon-dim">
			<p className="m-0" aria-live="polite">
				{m.admin_page_range({
					from: count === 0 ? 0 : offset + 1,
					to: count === 0 ? 0 : offset + count,
					total: totalCount,
				})}
			</p>
			<div className="flex gap-3">
				<Button
					variant="secondary"
					size="sm"
					disabled={offset === 0}
					onClick={() => onTurn(Math.max(0, offset - limit))}
				>
					{m.admin_page_prev()}
				</Button>
				<Button
					variant="secondary"
					size="sm"
					disabled={offset + limit >= totalCount}
					onClick={() => onTurn(offset + limit)}
				>
					{m.admin_page_next()}
				</Button>
			</div>
		</div>
	);
}
