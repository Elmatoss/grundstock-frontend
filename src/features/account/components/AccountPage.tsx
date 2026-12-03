import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { accountQueryOptions, forgetAccount } from "../api/account";
import {
	logoutEverywhereMutationOptions,
	logoutMutationOptions,
} from "../api/auth";
import { LOCALE_LABELS, ROLE_LABELS } from "../lib/labels";
import { AccountSection } from "./AccountSection";
import { ChangeEmailForm } from "./ChangeEmailForm";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { Notice } from "./Notice";

export function AccountPage() {
	// The _protected layout has loaded it and redirects once it turns null
	const { data: account } = useQuery(accountQueryOptions);
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	// Leave the signed-in pages first: forgetting the account while still on one
	// would send the _protected layout to the login instead
	const leave = async () => {
		await navigate({ to: "/" });
		forgetAccount(queryClient);
	};
	const logout = useMutation({ ...logoutMutationOptions, onSuccess: leave });
	const logoutEverywhere = useMutation({
		...logoutEverywhereMutationOptions,
		onSuccess: leave,
	});

	if (!account) return null;

	return (
		<main className="page-wrap py-16 sm:py-20">
			<div className="mx-auto flex max-w-2xl flex-col gap-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<h1 className="m-0 font-display text-4xl text-moon">
						{m.account_title()}
					</h1>
					{account.role === "admin" && (
						<Link to="/admin" className="btn btn-secondary btn-sm no-underline">
							{m.account_admin_link()}
						</Link>
					)}
				</div>

				<AccountSection title={m.account_data_title()}>
					<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
						<dt className="text-moon-dim">{m.field_name()}</dt>
						<dd className="m-0 text-moon">
							{account.firstName} {account.lastName}
						</dd>
						<dt className="text-moon-dim">{m.field_email()}</dt>
						<dd className="m-0 text-moon">{account.email}</dd>
						<dt className="text-moon-dim">{m.account_data_locale()}</dt>
						<dd className="m-0 text-moon">{LOCALE_LABELS[account.locale]()}</dd>
						<dt className="text-moon-dim">{m.account_data_role()}</dt>
						<dd className="m-0 text-moon">{ROLE_LABELS[account.role]()}</dd>
					</dl>
				</AccountSection>

				<ChangePasswordForm />
				<ChangeEmailForm />

				<AccountSection
					title={m.account_logout_title()}
					intro={m.account_logout_intro()}
				>
					<div className="flex flex-wrap gap-3">
						<Button
							onClick={() => logout.mutate()}
							disabled={logout.isPending || logoutEverywhere.isPending}
						>
							{m.account_logout()}
						</Button>
						<Button
							variant="secondary"
							onClick={() => logoutEverywhere.mutate()}
							disabled={logout.isPending || logoutEverywhere.isPending}
						>
							{m.account_logout_everywhere()}
						</Button>
					</div>
					{(logout.error || logoutEverywhere.error) && (
						<Notice className="mt-4">
							{errorMessage(logout.error ?? logoutEverywhere.error)}
						</Notice>
					)}
				</AccountSection>

				<DeleteAccountForm onDeleted={leave} />
			</div>
		</main>
	);
}
