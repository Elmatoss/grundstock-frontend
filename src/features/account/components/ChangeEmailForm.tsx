import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { requestEmailChangeMutationOptions } from "../api/account";
import { AccountSection } from "./AccountSection";
import { Field } from "./Field";
import { Notice } from "./Notice";

export function ChangeEmailForm() {
	const formRef = useRef<HTMLFormElement>(null);
	const change = useMutation(requestEmailChangeMutationOptions);

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		change.mutate(
			{
				email: String(form.get("email")),
				password: String(form.get("password")),
			},
			{ onSuccess: () => formRef.current?.reset() },
		);
	};

	return (
		<AccountSection
			title={m.change_email_title()}
			intro={m.change_email_intro()}
		>
			<form
				ref={formRef}
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={change.isPending}
			>
				<Field
					label={m.field_new_email()}
					name="email"
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
				<Field
					label={m.field_current_password()}
					name="password"
					type="password"
					autoComplete="current-password"
					maxLength={256}
					required
				/>
				{change.isError && <Notice>{errorMessage(change.error)}</Notice>}
				{change.isSuccess && (
					<Notice tone="success">
						{m.change_email_sent({ email: change.variables.email })}
					</Notice>
				)}
				<Button
					type="submit"
					className="self-start"
					disabled={change.isPending}
				>
					{m.change_email_submit()}
				</Button>
			</form>
		</AccountSection>
	);
}
