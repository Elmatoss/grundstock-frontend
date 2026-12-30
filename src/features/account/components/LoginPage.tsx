import { useMutation } from "@tanstack/react-query";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { errorMessage, retryMinutes } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import {
	loginMutationOptions,
	requestMagicLinkMutationOptions,
} from "../api/auth";
import { safeRedirect } from "../lib/guards";
import { AuthCard } from "./AuthCard";
import { CheckYourMail } from "./CheckYourMail";
import { Field } from "./Field";
import { Notice } from "./Notice";

// getRouteApi, not an import of the route itself: the route already imports this
const route = getRouteApi("/_auth/konto/anmelden");

export function LoginPage() {
	const { redirect } = route.useSearch();
	const navigate = useNavigate();
	const formRef = useRef<HTMLFormElement>(null);
	const login = useMutation(loginMutationOptions);
	const magicLink = useMutation(requestMagicLinkMutationOptions);

	if (magicLink.isSuccess) {
		return (
			<CheckYourMail onBack={() => magicLink.reset()}>
				{m.login_magic_link_sent({ email: magicLink.variables.email })}
			</CheckYourMail>
		);
	}

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		magicLink.reset();
		login.mutate(
			{
				email: String(form.get("email")),
				password: String(form.get("password")),
			},
			{
				onSuccess: () =>
					navigate({ href: safeRedirect(redirect) ?? "/konto", replace: true }),
			},
		);
	};

	// The link needs only the address: the password field may stay empty
	const sendLink = () => {
		const email = formRef.current?.elements.namedItem("email");
		if (!(email instanceof HTMLInputElement) || !email.reportValidity()) return;
		login.reset();
		magicLink.mutate({ email: email.value });
	};

	// The login limit blocks only the password; a magic link still gets through
	const loginError = login.error;
	const rateLimited = isApiError(loginError, "TOO_MANY_REQUESTS");
	const busy = login.isPending || magicLink.isPending;

	return (
		<AuthCard
			title={m.login_title()}
			intro={m.login_intro()}
			footer={
				<>
					<Link to="/konto/passwort-vergessen">{m.login_forgot_link()}</Link>
					<span>
						{m.login_no_account()}{" "}
						<Link to="/konto/registrieren">{m.login_register_link()}</Link>
					</span>
					<span>
						{m.login_ticket_code()}{" "}
						<Link to="/ticket/code">{m.ticket_to_code()}</Link>
					</span>
				</>
			}
		>
			<form
				ref={formRef}
				method="dialog"
				onSubmit={onSubmit}
				className="flex flex-col gap-5"
				aria-busy={busy}
			>
				<Field
					label={m.field_email()}
					name="email"
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
				<Field
					label={m.field_password()}
					name="password"
					type="password"
					autoComplete="current-password"
					maxLength={256}
					required
				/>
				{rateLimited ? (
					<Notice>
						{loginError.retryAfter !== null
							? m.login_rate_limited({
									minutes: retryMinutes(loginError.retryAfter),
								})
							: m.login_rate_limited_soon()}
					</Notice>
				) : (
					loginError && <Notice>{errorMessage(loginError)}</Notice>
				)}
				{magicLink.isError && <Notice>{errorMessage(magicLink.error)}</Notice>}
				<Button type="submit" size="lg" disabled={busy}>
					{login.isPending ? m.login_submitting() : m.login_submit()}
				</Button>
				<div className="flex flex-col gap-2 border-t border-border pt-5">
					<p className="m-0 text-sm text-moon-dim">
						{m.login_magic_link_intro()}
					</p>
					<Button
						type="button"
						variant={rateLimited ? "default" : "secondary"}
						onClick={sendLink}
						disabled={busy}
					>
						{magicLink.isPending
							? m.login_magic_link_sending()
							: m.login_magic_link_submit()}
					</Button>
				</div>
			</form>
		</AuthCard>
	);
}
