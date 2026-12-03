import { Outlet } from "@tanstack/react-router";

/** Centers the signed-out account pages' single card. */
export function AuthLayout() {
	return (
		<main className="page-wrap flex flex-1 justify-center py-16 sm:py-20">
			<div className="w-full max-w-md">
				<Outlet />
			</div>
		</main>
	);
}
