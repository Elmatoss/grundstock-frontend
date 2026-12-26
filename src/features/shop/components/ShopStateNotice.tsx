import { m } from "#/paraglide/messages";
import { formatDateTime } from "../lib/format";
import type { ShopState } from "../lib/sale";

function stateText(state: ShopState) {
	switch (state.kind) {
		case "open":
			return null;
		case "upcoming":
			return m.shop_upcoming({ date: formatDateTime(state.opensAt) });
		case "sold_out":
			return m.shop_all_sold_out();
		case "closed":
			return m.shop_closed();
		case "nothing_listed":
			return m.shop_nothing_listed();
	}
}

/** Why nothing can be bought right now. */
export function ShopStateNotice({ state }: { state: ShopState }) {
	const text = stateText(state);
	return text && <p className="m-0 text-moon">{text}</p>;
}
