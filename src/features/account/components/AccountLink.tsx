import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { m } from "#/paraglide/messages";
import { accountQueryOptions } from "../api/account";

/**
 * "Anmelden" or "Konto" in the header. Browser only: the server can't see the
 * session cookie, so a server-rendered guess would flip on hydration. Renders
 * nothing until the answer is in; an unreachable API counts as signed out.
 */
export function AccountLink() {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	const { data: account, isPending } = useQuery({
		...accountQueryOptions,
		enabled: mounted,
	});

	if (!mounted || isPending) return null;

	const label = account ? m.nav_account() : m.nav_login();
	return (
		<Link
			to={account ? "/konto" : "/konto/anmelden"}
			className="flex items-center gap-1.5 text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
			activeProps={{ className: "text-moon" }}
		>
			<UserRound aria-hidden="true" className="size-4.5" />
			<span className="sr-only sm:not-sr-only">{label}</span>
		</Link>
	);
}
