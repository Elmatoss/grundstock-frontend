import { createFileRoute, redirect } from "@tanstack/react-router";

// Stable short URL for print/QR/socials, leads to the homepage's helfen section.
export const Route = createFileRoute("/helfen")({
	beforeLoad: () => {
		throw redirect({ to: "/", hash: "helfen" });
	},
});
