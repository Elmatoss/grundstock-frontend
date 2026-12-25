import type { FileRoutesById } from "#/routeTree.gen";
import { site } from "./site";

// Its address holds the order's token, which is nobody else's business
const ORDER_ROUTE: keyof FileRoutesById = "/bestellung";

// From then on the token is in this tab's history, where the script would come across it
let hasShownOrder = false;

interface AnalyticsScript {
	src: string;
	defer: boolean;
	"data-cf-beacon": string;
}

/** Cloudflare Web Analytics, for the root route's head. */
export function analyticsScripts(
	routeIds: readonly string[],
): AnalyticsScript[] {
	if (routeIds.includes(ORDER_ROUTE)) {
		// Not on the Worker, where this module serves everyone
		if (typeof document !== "undefined") hasShownOrder = true;
		return [];
	}
	if (!site.cfBeaconToken || hasShownOrder) return [];
	return [
		{
			src: "https://static.cloudflareinsights.com/beacon.min.js",
			defer: true,
			"data-cf-beacon": JSON.stringify({ token: site.cfBeaconToken }),
		},
	];
}
