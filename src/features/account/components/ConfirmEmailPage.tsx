import { useMutation } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { confirmEmailChangeMutationOptions } from "../api/auth";
import { AuthCard } from "./AuthCard";
import { InvalidLink } from "./InvalidLink";
import { Notice } from "./Notice";

const route = getRouteApi("/_auth/konto/email-bestaetigen");

// Needs no session: the new address's mail may be opened on another device.
// A button, not a call on load, for the mail scanners (see MagicLinkPage).
export function ConfirmEmailPage() {
	const { token } = route.useSearch();
	const confirm = useMutation(confirmEmailChangeMutationOptions);

	if (!token || isApiError(confirm.error, "INVALID_TOKEN")) {
		return <InvalidLink to="/konto">{m.confirm_email_invalid()}</InvalidLink>;
	}

	if (confirm.isSuccess) {
		return (
			<AuthCard title={m.confirm_email_done_title()}>
				<div className="flex flex-col gap-5">
					<Notice tone="success">{m.confirm_email_done()}</Notice>
					<Link to="/konto" className="btn btn-primary self-start no-underline">
						{m.confirm_email_to_account()}
					</Link>
				</div>
			</AuthCard>
		);
	}

	return (
		<AuthCard title={m.confirm_email_title()} intro={m.confirm_email_intro()}>
			<div className="flex flex-col gap-5">
				{confirm.isError && <Notice>{errorMessage(confirm.error)}</Notice>}
				<Button
					size="lg"
					disabled={confirm.isPending}
					onClick={() => confirm.mutate({ token })}
				>
					{confirm.isPending
						? m.confirm_email_submitting()
						: m.confirm_email_submit()}
				</Button>
			</div>
		</AuthCard>
	);
}
