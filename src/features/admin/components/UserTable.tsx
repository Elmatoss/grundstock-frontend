import { useMutation } from "@tanstack/react-query";
import { NativeSelect } from "#/components/ui/native-select";
import { Notice } from "#/features/account/components/Notice";
import { ROLE_LABELS, ROLES } from "#/features/account/lib/labels";
import { errorMessage } from "#/lib/api/error-message";
import { FESTIVAL_TIME_ZONE, intlLocale } from "#/lib/intl";
import { m } from "#/paraglide/messages";
import { setUserRoleMutationOptions, type User } from "../api/users";
import type { SortField } from "../types";

interface UserTableProps {
	users: readonly User[];
	/** The signed-in admin, whose own role the API won't change. */
	selfId: string | undefined;
	sortBy: SortField;
	sortDir: "asc" | "desc";
	onSort: (field: SortField) => void;
}

export function UserTable({
	users,
	selfId,
	sortBy,
	sortDir,
	onSort,
}: UserTableProps) {
	const setRole = useMutation(setUserRoleMutationOptions);
	const dateFormat = new Intl.DateTimeFormat(intlLocale(), {
		dateStyle: "medium",
		timeZone: FESTIVAL_TIME_ZONE,
	});

	const header = (field: SortField, label: string) => (
		<th
			scope="col"
			className="px-4 py-3 font-semibold"
			aria-sort={
				sortBy === field
					? sortDir === "asc"
						? "ascending"
						: "descending"
					: undefined
			}
		>
			<button
				type="button"
				onClick={() => onSort(field)}
				className="inline-flex items-center gap-1 text-moon-dim transition-colors hover:text-moon"
			>
				{label}
				<span aria-hidden="true" className="text-glow">
					{sortBy === field ? (sortDir === "asc" ? "↑" : "↓") : ""}
				</span>
			</button>
		</th>
	);

	const failed = setRole.isError
		? users.find((user) => user.id === setRole.variables?.id)
		: undefined;

	return (
		<div className="flex flex-col gap-4">
			{setRole.isError && (
				<Notice>
					{m.admin_role_failed({ email: failed?.email ?? "" })}{" "}
					{errorMessage(setRole.error)}
				</Notice>
			)}
			<div className="overflow-x-auto rounded-xs border border-border bg-night-soft/50">
				<table className="w-full min-w-3xl border-collapse text-left text-sm">
					<thead className="border-b border-border">
						<tr>
							{header("lastName", m.admin_col_name())}
							{header("email", m.field_email())}
							<th scope="col" className="px-4 py-3 font-semibold text-moon-dim">
								{m.admin_col_role()}
							</th>
							<th scope="col" className="px-4 py-3 font-semibold text-moon-dim">
								{m.admin_col_status()}
							</th>
							{header("createdAt", m.admin_col_created())}
						</tr>
					</thead>
					<tbody>
						{users.length === 0 && (
							<tr>
								<td colSpan={5} className="px-4 py-8 text-center text-moon-dim">
									{m.admin_empty()}
								</td>
							</tr>
						)}
						{users.map((user) => {
							const isSelf = user.id === selfId;
							const pending =
								setRole.isPending && setRole.variables.id === user.id;
							return (
								<tr
									key={user.id}
									className="border-b border-border last:border-b-0"
								>
									<td className="px-4 py-3 text-moon">
										{user.lastName === null ? (
											<span className="text-moon-dim italic">
												{m.admin_no_name()}
											</span>
										) : (
											`${user.lastName}, ${user.firstName ?? ""}`
										)}
									</td>
									<td className="px-4 py-3 text-moon">{user.email}</td>
									<td className="px-4 py-3">
										<NativeSelect
											aria-label={m.admin_role_for({ email: user.email })}
											value={pending ? setRole.variables.role : user.role}
											disabled={isSelf || setRole.isPending}
											title={isSelf ? m.admin_role_self() : undefined}
											className="h-9"
											onChange={(event) => {
												const role = ROLES.find(
													(value) => value === event.target.value,
												);
												if (role) setRole.mutate({ id: user.id, role });
											}}
										>
											{ROLES.map((role) => (
												<option key={role} value={role}>
													{ROLE_LABELS[role]()}
												</option>
											))}
										</NativeSelect>
									</td>
									<td className="px-4 py-3 text-moon-dim">
										{user.emailVerifiedAt
											? m.admin_status_verified()
											: m.admin_status_unverified()}
										{!user.hasPassword && ` · ${m.admin_status_no_password()}`}
									</td>
									<td className="px-4 py-3 whitespace-nowrap text-moon-dim">
										{dateFormat.format(new Date(user.createdAt))}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}
