import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { deleteAccountMutationOptions } from "../api/account";
import { AccountSection } from "./AccountSection";
import { Field } from "./Field";
import { Notice } from "./Notice";

interface DeleteAccountFormProps {
	/** Leaves the signed-in pages, then forgets the account. */
	onDeleted: () => Promise<void>;
}

export function DeleteAccountForm({ onDeleted }: DeleteAccountFormProps) {
	const remove = useMutation({
		...deleteAccountMutationOptions,
		onSuccess: onDeleted,
	});

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		remove.mutate({ password: String(form.get("password")) });
	};

	return (
		<AccountSection
			title={m.delete_account_title()}
			intro={m.delete_account_intro()}
			danger
		>
			<form
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={remove.isPending}
			>
				<Field
					label={m.field_current_password()}
					name="password"
					type="password"
					autoComplete="current-password"
					maxLength={256}
					required
				/>
				<label className="flex items-start gap-3 text-sm text-moon">
					<input
						type="checkbox"
						name="confirm"
						required
						className="mt-0.5 size-4 accent-destructive"
					/>
					{m.delete_account_confirm()}
				</label>
				{remove.isError && <Notice>{errorMessage(remove.error)}</Notice>}
				<p className="m-0 text-xs text-moon-dim">
					{m.delete_account_no_password()}{" "}
					<Link to="/konto/passwort-vergessen">{m.login_forgot_link()}</Link>
				</p>
				<Button
					type="submit"
					variant="destructive"
					className="self-start"
					disabled={remove.isPending}
				>
					{m.delete_account_submit()}
				</Button>
			</form>
		</AccountSection>
	);
}
