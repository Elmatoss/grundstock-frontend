import { createFileRoute } from "@tanstack/react-router";
import { AuthLayout } from "#/features/account/components/AuthLayout";

// The signed-out account pages. Rendered on the server like any page: none of
// them needs the session, they only call the API from the browser.
export const Route = createFileRoute("/_auth")({
	component: AuthLayout,
});
