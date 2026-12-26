import { formatDateTime } from "#/features/shop/lib/format";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import type { ProductProblem } from "./productForm";

const TEXTS = {
	missing: () => m.admin_time_missing(),
	skipped: () => m.admin_time_skipped(),
	end_before_start: () => m.admin_end_before_start(),
	after_edition: ({ endsAt }) =>
		m.admin_sale_after_edition({ date: formatDateTime(endsAt) }),
	price_unreadable: () => m.admin_price_unreadable(),
	price_too_high: () => m.admin_price_too_high(),
	not_dearer: () => m.admin_price_not_dearer(),
	free_but_listed: () => m.admin_price_free_but_listed(),
} satisfies Record<ProductProblem, (edition: Edition) => string>;

export function productProblemText(problem: ProductProblem, edition: Edition) {
	return TEXTS[problem](edition);
}
