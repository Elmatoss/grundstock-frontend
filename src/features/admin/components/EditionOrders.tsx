import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import { orderListQueryOptions } from "../api/orders";
import { useOrderSearch } from "../hooks/useOrderSearch";
import { AdminHeading } from "./AdminHeading";
import { EditionSelect } from "./EditionSelect";
import { OrderTable } from "./OrderTable";
import { Pager } from "./Pager";

interface EditionOrdersProps {
	edition: Edition;
	editions: readonly Edition[];
	onPickYear: (year: number) => void;
}

/** An edition's orders in pages, or the ones of a reference or an address. */
export function EditionOrders({
	edition,
	editions,
	onPickYear,
}: EditionOrdersProps) {
	const { search, offset, find, turnTo } = useOrderSearch(edition.id);
	const [typed, setTyped] = useState(search);
	const orders = useQuery(
		orderListQueryOptions(edition.id, { search, offset }),
	);

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={m.admin_tab_orders()} intro={m.admin_orders_intro()}>
				<EditionSelect
					editions={editions}
					value={edition}
					onPick={onPickYear}
				/>
			</AdminHeading>

			<form
				aria-label={m.admin_search_label()}
				className="flex flex-wrap items-start gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					const wanted = typed.trim();
					// The same search again asks whether the order is there by now
					if (wanted === search && offset === 0) void orders.refetch();
					else find(wanted);
				}}
			>
				<div className="min-w-60 flex-1">
					<Field
						label={m.admin_orders_search()}
						hint={m.admin_orders_search_hint()}
						type="search"
						maxLength={255}
						// The browser would offer buyers' addresses to whoever sits here next
						autoComplete="off"
						value={typed}
						onChange={({ target }) => setTyped(target.value)}
					/>
				</div>
				<Button type="submit" className="mt-6.5">
					{m.admin_search_submit()}
				</Button>
			</form>

			{orders.data ? (
				<>
					{(orders.isRefetchError ||
						orders.failureCount > 0 ||
						orders.isPaused) && <Notice>{m.admin_stale()}</Notice>}
					<OrderTable
						orders={orders.data.data}
						empty={
							search
								? m.admin_orders_none_found({ year: edition.year })
								: m.admin_orders_empty()
						}
					/>
					<Pager
						meta={orders.data.meta}
						count={orders.data.data.length}
						onTurn={turnTo}
					/>
				</>
			) : orders.error ? (
				<div className="flex flex-col items-start gap-4">
					<Notice>
						{m.admin_orders_failed()} {errorMessage(orders.error)}
					</Notice>
					<Button
						variant="secondary"
						disabled={orders.isFetching}
						onClick={() => orders.refetch()}
					>
						{m.admin_retry()}
					</Button>
				</div>
			) : (
				<output className="text-moon-dim">{m.state_loading()}</output>
			)}
		</main>
	);
}
