import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { NativeSelect } from "#/components/ui/native-select";
import { accountQueryOptions } from "#/features/account/api/account";
import { ROLE_LABELS, ROLES } from "#/features/account/lib/labels";
import { m } from "#/paraglide/messages";
import { userListQueryOptions } from "../api/users";
import { normalizeUserQuery, type SortField, type UserSearch } from "../types";
import { AdminHeading } from "./AdminHeading";
import { UserTable } from "./UserTable";

const route = getRouteApi("/_protected/_admin/admin/");

export function UsersPage() {
	const search = route.useSearch();
	const navigate = route.useNavigate();
	const query = normalizeUserQuery(search);
	const { data: page } = useSuspenseQuery(userListQueryOptions(query));
	const { data: me } = useQuery(accountQueryOptions);

	const update = (next: UserSearch) =>
		navigate({ search: (prev) => ({ ...prev, ...next }) });

	const onFilter = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		update({
			search: String(form.get("search") ?? "").trim() || undefined,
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

	const { offset, limit, totalCount } = page.meta;
	const from = page.data.length === 0 ? 0 : offset + 1;
	const to = offset + page.data.length;

	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={m.admin_tab_users()} intro={m.admin_intro()} />

			<form
				onSubmit={onFilter}
				aria-label={m.admin_search_label()}
				className="flex flex-wrap items-end gap-3"
				// A new URL brings new defaults for the uncontrolled fields
				key={`${search.search ?? ""}|${search.role ?? ""}`}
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
						name="search"
						type="search"
						maxLength={255}
						defaultValue={search.search ?? ""}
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
						defaultValue={search.role ?? ""}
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

			<UserTable
				users={page.data}
				selfId={me?.id}
				sortBy={query.sortBy}
				sortDir={query.sortDir}
				onSort={sort}
			/>

			<div className="flex flex-wrap items-center justify-between gap-4 text-sm text-moon-dim">
				<p className="m-0" aria-live="polite">
					{m.admin_page_range({ from, to, total: totalCount })}
				</p>
				<div className="flex gap-3">
					<Button
						variant="secondary"
						size="sm"
						disabled={offset === 0}
						onClick={() =>
							update({ offset: Math.max(0, offset - limit) || undefined })
						}
					>
						{m.admin_page_prev()}
					</Button>
					<Button
						variant="secondary"
						size="sm"
						disabled={offset + limit >= totalCount}
						onClick={() => update({ offset: offset + limit })}
					>
						{m.admin_page_next()}
					</Button>
				</div>
			</div>
		</main>
	);
}
