import { Button } from "#/components/ui/button";
import { Notice } from "#/features/account/components/Notice";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { LineProblem } from "../lib/pricing";

interface LineNoticeProps {
	name: string;
	quantity: number;
	/** What the shop's list says about the line by now. */
	problem: LineProblem | undefined;
	/** Whether the last refusal named the line. */
	isRefused: boolean;
	refusal: unknown;
	onRemove: () => void;
}

function lineText({
	quantity,
	problem,
	isRefused,
	refusal,
}: Pick<LineNoticeProps, "quantity" | "problem" | "isRefused" | "refusal">) {
	if (problem?.kind === "not_on_sale") return m.shop_line_not_on_sale();
	if (problem) {
		return problem.max === 0
			? m.shop_line_sold_out()
			: m.shop_line_too_many({
					max: problem.max,
					count: quantity - problem.max,
				});
	}
	if (!isRefused) return null;
	if (isApiError(refusal, "SALE_CLOSED")) return m.shop_line_not_on_sale();
	return isApiError(refusal, "SOLD_OUT")
		? m.shop_line_refused()
		: m.shop_field_invalid();
}

/** Why a line of the cart can't be ordered. Nothing leaves the cart by itself: the buyer decides who goes. */
export function LineNotice({ name, onRemove, ...line }: LineNoticeProps) {
	const text = lineText(line);
	if (!text) return null;
	return (
		<Notice className="flex flex-wrap items-center justify-between gap-3">
			<span className="min-w-0 flex-1 basis-60">
				<strong>{name}:</strong> {text}
			</span>
			<Button type="button" variant="outline" size="sm" onClick={onRemove}>
				{m.shop_line_remove()}
			</Button>
		</Notice>
	);
}
