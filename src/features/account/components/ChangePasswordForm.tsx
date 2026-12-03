import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { changePasswordMutationOptions } from "../api/account";
import { AccountSection } from "./AccountSection";
import { Field, NEW_PASSWORD } from "./Field";
import { Notice } from "./Notice";

export function ChangePasswordForm() {
	const formRef = useRef<HTMLFormElement>(null);
	const change = useMutation(changePasswordMutationOptions);

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		change.mutate(
			{
				currentPassword: String(form.get("currentPassword")),
				newPassword: String(form.get("newPassword")),
			},
			{ onSuccess: () => formRef.current?.reset() },
		);
	};

	return (
		<AccountSection
			title={m.change_password_title()}
			intro={m.change_password_intro()}
		>
			<form
				ref={formRef}
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={change.isPending}
			>
				<Field
					label={m.field_current_password()}
					name="currentPassword"
					type="password"
					autoComplete="current-password"
					maxLength={256}
					required
				/>
				<Field
					label={m.field_new_password()}
					name="newPassword"
					hint={m.field_new_password_hint()}
					{...NEW_PASSWORD}
				/>
				{change.isError && <Notice>{errorMessage(change.error)}</Notice>}
				{change.isSuccess && (
					<Notice tone="success">{m.change_password_done()}</Notice>
				)}
				<Button
					type="submit"
					className="self-start"
					disabled={change.isPending}
				>
					{m.change_password_submit()}
				</Button>
			</form>
		</AccountSection>
	);
}
