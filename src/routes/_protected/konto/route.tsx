import { createFileRoute } from "@tanstack/react-router";
import { AccountLayout } from "#/features/account/components/AccountLayout";

export const Route = createFileRoute("/_protected/konto")({
	component: AccountLayout,
});
