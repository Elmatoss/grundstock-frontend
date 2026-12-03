import { Link, type LinkProps } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { AuthCard } from "./AuthCard";

interface InvalidLinkProps {
	/** Where a new link is asked for. */
	to: LinkProps["to"];
	/** Why that page, in a sentence. */
	children: React.ReactNode;
}

/** A mailed link that was used, expired, never sent, or is cut off (INVALID_TOKEN). */
export function InvalidLink({ to, children }: InvalidLinkProps) {
	return (
		<AuthCard title={m.invalid_link_title()}>
			<div className="flex flex-col gap-5">
				<p className="m-0 text-moon-dim">{children}</p>
				<Link to={to} className="btn btn-primary self-start no-underline">
					{m.invalid_link_cta()}
				</Link>
			</div>
		</AuthCard>
	);
}
