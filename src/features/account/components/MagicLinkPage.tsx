import { useMutation } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Button } from "#/components/ui/button";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import { consumeMagicLinkMutationOptions } from "../api/auth";
import { AuthCard } from "./AuthCard";
import { InvalidLink } from "./InvalidLink";
import { Notice } from "./Notice";

const route = getRouteApi("/_auth/konto/anmeldelink");

// A button, not a call on load: mail scanners open every link in a mail, and
// would use up the token before its owner gets to click it
export function MagicLinkPage() {
	const { token } = route.useSearch();
	const navigate = useNavigate();
	const consume = useMutation(consumeMagicLinkMutationOptions);

	if (!token || isApiError(consume.error, "INVALID_TOKEN")) {
		return (
			<InvalidLink to="/konto/anmelden">{m.magic_link_invalid()}</InvalidLink>
		);
	}

	return (
		<AuthCard title={m.magic_link_title()} intro={m.magic_link_intro()}>
			<div className="flex flex-col gap-5">
				{consume.isError && <Notice>{errorMessage(consume.error)}</Notice>}
				<Button
					size="lg"
					disabled={consume.isPending}
					onClick={() =>
						consume.mutate(
							{ token },
							{ onSuccess: () => navigate({ to: "/konto", replace: true }) },
						)
					}
				>
					{consume.isPending ? m.login_submitting() : m.magic_link_submit()}
				</Button>
			</div>
		</AuthCard>
	);
}
