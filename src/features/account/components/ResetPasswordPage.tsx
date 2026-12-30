import { useMutation } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { resetPasswordMutationOptions } from "../api/auth";
import { AuthCard } from "./AuthCard";
import { Field, NEW_PASSWORD } from "./Field";
import { InvalidLink } from "./InvalidLink";
import { Notice } from "./Notice";

const route = getRouteApi("/_auth/konto/passwort-zuruecksetzen");

export function ResetPasswordPage() {
	const { token } = route.useSearch();
	const navigate = useNavigate();
	const reset = useMutation(resetPasswordMutationOptions);

	if (!token || isApiError(reset.error, "INVALID_TOKEN")) {
		return (
			<InvalidLink to="/konto/passwort-vergessen">
				{m.reset_password_invalid()}
			</InvalidLink>
		);
	}

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		reset.mutate(
			{ token, password: String(form.get("password")) },
			{ onSuccess: () => navigate({ to: "/konto", replace: true }) },
		);
	};

	return (
		<AuthCard title={m.reset_password_title()} intro={m.reset_password_intro()}>
			<form
				method="dialog"
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={reset.isPending}
			>
				<Field
					label={m.field_new_password()}
					name="password"
					hint={m.field_new_password_hint()}
					{...NEW_PASSWORD}
				/>
				{reset.isError && <Notice>{errorMessage(reset.error)}</Notice>}
				<Button type="submit" size="lg" disabled={reset.isPending}>
					{reset.isPending
						? m.reset_password_submitting()
						: m.reset_password_submit()}
				</Button>
			</form>
		</AuthCard>
	);
}
