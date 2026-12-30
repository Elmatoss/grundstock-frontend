import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";
import { registerMutationOptions } from "../api/auth";
import { AltchaWidget } from "./AltchaWidget";
import { AuthCard } from "./AuthCard";
import { CheckYourMail } from "./CheckYourMail";
import { Field } from "./Field";
import { Notice } from "./Notice";

export function RegisterPage() {
	const register = useMutation(registerMutationOptions);
	const [altcha, setAltcha] = useState<string | null>(null);
	// A solution is spent once sent: every failed attempt solves a new challenge
	const [attempt, setAttempt] = useState(0);

	if (register.isSuccess) {
		return (
			<CheckYourMail onBack={() => register.reset()}>
				{m.register_sent({ email: register.variables.email })}
			</CheckYourMail>
		);
	}

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!altcha) return;
		const form = new FormData(event.currentTarget);
		register.mutate(
			{ email: String(form.get("email")), locale: getLocale(), altcha },
			{
				onError: () => {
					setAltcha(null);
					setAttempt((n) => n + 1);
				},
			},
		);
	};

	return (
		<AuthCard
			title={m.register_title()}
			intro={m.register_intro()}
			footer={
				<span>
					{m.register_has_account()}{" "}
					<Link to="/konto/anmelden">{m.register_login_link()}</Link>
				</span>
			}
		>
			<form
				method="dialog"
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={register.isPending}
			>
				<Field
					label={m.field_email()}
					name="email"
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
				<AltchaWidget key={attempt} onPayload={setAltcha} />
				{register.isError && <Notice>{errorMessage(register.error)}</Notice>}
				<Button
					type="submit"
					size="lg"
					disabled={!altcha || register.isPending}
				>
					{register.isPending ? m.register_submitting() : m.register_submit()}
				</Button>
				{!altcha && (
					<p className="m-0 text-xs text-moon-dim">
						{m.register_altcha_hint()}
					</p>
				)}
			</form>
		</AuthCard>
	);
}
