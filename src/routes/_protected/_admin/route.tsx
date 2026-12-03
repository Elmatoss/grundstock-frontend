import { createFileRoute } from "@tanstack/react-router";
import { requireAdmin } from "#/features/account/lib/guards";

export const Route = createFileRoute("/_protected/_admin")({
	beforeLoad: ({ context }) => requireAdmin(context.account),
});
