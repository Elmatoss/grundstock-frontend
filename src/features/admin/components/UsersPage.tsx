import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { NativeSelect } from "#/components/ui/native-select";
import { accountQueryOptions } from "#/features/account/api/account";
import { Notice } from "#/features/account/components/Notice";
import { ROLE_LABELS, ROLES } from "#/features/account/lib/labels";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { userListQueryOptions } from "../api/users";
import { normalizeUserQuery, type SortField, type UserSearch } from "../types";
import { AdminHeading } from "./AdminHeading";
import { Pager } from "./Pager";
import { UserTable } from "./UserTable";

const route = getRouteApi("/_protected/_admin/admin/");

export function UsersPage() {
	const address = route.useSearch();
	const navigate = route.useNavigate();
	const [search, setSearch] = useState("");
	const [typed, setTyped] = useState("");
	const query = normalizeUserQuery(address, search);
	const users = useQuery({
		...userListQueryOptions(query),
		placeholderData: keepPreviousData,
	});
	const { data: me } = useQuery(accountQueryOptions);

	// Going back would bring the page of another search, which the address doesn't know
	const update = (next: UserSearch) =>
		navigate({ search: { ...address, ...next }, replace: true });

	const onFilter = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		setSearch(typed.trim());
		update({
			role: ROLES.find((role) => role === form.get("role")),
			offset: undefined,
		});
	};

	// Another column starts in its natural order (newest first, A to Z); the
	// current one flips. The API's default (createdAt, desc) stays out of the URL.
	const sort = (field: SortField) => {
		const sortDir =
			query.sortBy === field
				? query.sortDir === "asc"
					? "desc"
					: "asc"
				: field === "createdAt"
					? "desc"
					: "asc";
		const isDefault = field === "createdAt" && sortDir === "desc";
		update({
			sortBy: isDefault ? undefined : field,
			sortDir: isDefault ? undefined : sortDir,
			offset: undefined,
		});
	};

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={m.admin_tab_users()} intro={m.admin_intro()} />

			<form
				onSubmit={onFilter}
				aria-label={m.admin_search_label()}
				className="flex flex-wrap items-end gap-3"
			>
				<div className="flex min-w-60 flex-1 flex-col gap-1.5">
					<label
						htmlFor="admin-search"
						className="text-sm font-semibold text-moon"
					>
						{m.admin_search_label()}
					</label>
					<Input
						id="admin-search"
						type="search"
						maxLength={255}
						// The browser would offer the addresses to whoever sits here next
						autoComplete="off"
						value={typed}
						onChange={({ target }) => setTyped(target.value)}
						placeholder={m.admin_search_placeholder()}
					/>
				</div>
				<div className="flex flex-col gap-1.5">
					<label
						htmlFor="admin-role"
						className="text-sm font-semibold text-moon"
					>
						{m.admin_role_filter()}
					</label>
					<NativeSelect
						id="admin-role"
						name="role"
						// A new URL brings a new default
						key={address.role ?? ""}
						defaultValue={address.role ?? ""}
					>
						<option value="">{m.admin_role_all()}</option>
						{ROLES.map((role) => (
							<option key={role} value={role}>
								{ROLE_LABELS[role]()}
							</option>
						))}
					</NativeSelect>
				</div>
				<Button type="submit">{m.admin_search_submit()}</Button>
			</form>

			{users.data ? (
				<>
					<UserTable
						users={users.data.data}
						selfId={me?.id}
						sortBy={query.sortBy}
						sortDir={query.sortDir}
						onSort={sort}
					/>
					<Pager
						meta={users.data.meta}
						count={users.data.data.length}
						onTurn={(offset) => update({ offset: offset || undefined })}
					/>
				</>
			) : users.error ? (
				<div className="flex flex-col items-start gap-4">
					<Notice>
						{m.admin_users_failed()} {errorMessage(users.error)}
					</Notice>
					<Button
						variant="secondary"
						disabled={users.isFetching}
						onClick={() => users.refetch()}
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
