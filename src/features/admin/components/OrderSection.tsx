interface OrderSectionProps {
	title: string;
	children: React.ReactNode;
}

/** A part of an order's page under its own heading. */
export function OrderSection({ title, children }: OrderSectionProps) {
	return (
		<section className="flex flex-col gap-4">
			<h2 className="m-0 font-display text-2xl font-normal text-moon">
				{title}
			</h2>
			{children}
		</section>
	);
}
