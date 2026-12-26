import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";

interface PlacedOrderProps {
	onContinue: () => void;
	onOrderAgain: () => void;
}

/** While the browser is on its way to the order page, and after coming back from there. */
export function PlacedOrder({ onContinue, onOrderAgain }: PlacedOrderProps) {
	return (
		<div className="flex flex-col items-start gap-5">
			<h2 className="m-0 font-display text-2xl text-moon">
				{m.shop_placed_title()}
			</h2>
			<p className="m-0 text-moon-dim">{m.shop_placed_text()}</p>
			{/* A button, not a link: the token stays out of the page and needs a full page load (D70) */}
			<Button size="lg" onClick={onContinue}>
				{m.shop_placed_continue()}
			</Button>
			<Button variant="outline" onClick={onOrderAgain}>
				{m.shop_placed_again()}
			</Button>
		</div>
	);
}
