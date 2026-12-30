import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { forgotPasswordMutationOptions } from "../api/auth";
import { AuthCard } from "./AuthCard";
import { CheckYourMail } from "./CheckYourMail";
import { Field } from "./Field";
import { Notice } from "./Notice";

export function ForgotPasswordPage() {
	const forgot = useMutation(forgotPasswordMutationOptions);

	if (forgot.isSuccess) {
		return (
			<CheckYourMail onBack={() => forgot.reset()}>
				{m.forgot_sent({ email: forgot.variables.email })}
			</CheckYourMail>
		);
	}

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		forgot.mutate({ email: String(form.get("email")) });
	};

	return (
		<AuthCard
			title={m.forgot_title()}
			intro={m.forgot_intro()}
			footer={<Link to="/konto/anmelden">{m.forgot_back_to_login()}</Link>}
		>
			<form
				method="dialog"
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={forgot.isPending}
			>
				<Field
					label={m.field_email()}
					name="email"
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
				{forgot.isError && <Notice>{errorMessage(forgot.error)}</Notice>}
				<Button type="submit" size="lg" disabled={forgot.isPending}>
					{forgot.isPending ? m.forgot_submitting() : m.forgot_submit()}
				</Button>
			</form>
		</AuthCard>
	);
}
