import { useMutation } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";
import { verifyEmailMutationOptions } from "../api/auth";
import { LOCALE_LABELS } from "../lib/labels";
import { AuthCard } from "./AuthCard";
import { Field, NEW_PASSWORD } from "./Field";
import { InvalidLink } from "./InvalidLink";
import { Notice } from "./Notice";

const route = getRouteApi("/_auth/konto/registrierung-bestaetigen");

/**
 * Where the registration mail's link lands. Registering took only the address,
 * so the name comes in here, with the password and the language of this page,
 * which becomes the account's.
 */
export function ConfirmRegistrationPage() {
	const { token } = route.useSearch();
	const navigate = useNavigate();
	const verify = useMutation(verifyEmailMutationOptions);

	if (!token || isApiError(verify.error, "INVALID_TOKEN")) {
		return (
			<InvalidLink to="/konto/registrieren">
				{m.confirm_registration_invalid()}
			</InvalidLink>
		);
	}

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		verify.mutate(
			{
				token,
				firstName: String(form.get("firstName")).trim(),
				lastName: String(form.get("lastName")).trim(),
				password: String(form.get("password")),
				locale: getLocale(),
			},
			{ onSuccess: () => navigate({ to: "/konto", replace: true }) },
		);
	};

	return (
		<AuthCard
			title={m.confirm_registration_title()}
			intro={m.confirm_registration_intro()}
		>
			<form
				method="dialog"
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={verify.isPending}
			>
				<div className="grid gap-5 sm:grid-cols-2">
					<Field
						label={m.field_first_name()}
						name="firstName"
						autoComplete="given-name"
						maxLength={100}
						// The API wants a non-space character, not only a non-empty value
						pattern=".*\S.*"
						required
					/>
					<Field
						label={m.field_last_name()}
						name="lastName"
						autoComplete="family-name"
						maxLength={100}
						pattern=".*\S.*"
						required
					/>
				</div>
				<Field
					label={m.field_new_password()}
					name="password"
					hint={m.field_new_password_hint()}
					{...NEW_PASSWORD}
				/>
				<p className="m-0 text-xs text-moon-dim">
					{m.confirm_registration_locale({
						language: LOCALE_LABELS[getLocale()](),
					})}
				</p>
				{verify.isError && <Notice>{errorMessage(verify.error)}</Notice>}
				<Button type="submit" size="lg" disabled={verify.isPending}>
					{verify.isPending
						? m.confirm_registration_submitting()
						: m.confirm_registration_submit()}
				</Button>
			</form>
		</AuthCard>
	);
}
