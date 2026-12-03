import { Link } from "@tanstack/react-router";
import { LanguageSwitcher } from "#/components/LanguageSwitcher";
import { LogoMark } from "#/components/LogoMark";
import { SiteMenu } from "#/components/SiteMenu";
import { AccountLink } from "#/features/account/components/AccountLink";
import { useFestival } from "#/features/festival/hooks/useFestival";
import { m } from "#/paraglide/messages";

export default function Header() {
	const { featured } = useFestival();
	const anchors = [["helfen", m.nav_helfen()]] as const;

	return (
		// Height is pinned to --header-height (rather than left to the tallest
		// child) so the timetable's sticky day headers can offset by exactly the
		// same value instead of approximating it
		<header className="sticky top-0 z-50 box-border h-(--header-height) border-b border-border bg-night/70 backdrop-blur-md">
			<nav className="page-wrap flex h-full items-center justify-between gap-4">
				<Link
					to="/"
					className="flex items-center gap-2.5 text-moon no-underline hover:text-moon"
				>
					<LogoMark className="h-6" />
					<span className="wordmark text-base sm:text-lg">
						Grundstock <span className="text-glow">{featured?.year ?? ""}</span>
					</span>
				</Link>
				<div className="hidden items-center gap-6 md:flex">
					<Link
						to="/lineup"
						className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						activeProps={{ className: "text-moon" }}
					>
						{m.nav_lineup()}
					</Link>
					<Link
						to="/timetable"
						className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						activeProps={{ className: "text-moon" }}
					>
						{m.nav_timetable()}
					</Link>
					<Link
						to="/workshops"
						className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						activeProps={{ className: "text-moon" }}
					>
						{m.nav_workshops()}
					</Link>
					{anchors.map(([hash, label]) => (
						<Link
							key={hash}
							to="/"
							hash={hash}
							className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						>
							{label}
						</Link>
					))}
					<Link
						to="/anreise"
						className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						activeProps={{ className: "text-moon" }}
					>
						{m.nav_anreise()}
					</Link>
					<Link
						to="/infos"
						className="text-sm font-semibold text-moon-dim no-underline transition-colors hover:text-moon"
						activeProps={{ className: "text-moon" }}
					>
						{m.nav_infos()}
					</Link>
				</div>
				<div className="flex items-center gap-3">
					<AccountLink />
					<LanguageSwitcher />
					<SiteMenu />
				</div>
			</nav>
		</header>
	);
}
