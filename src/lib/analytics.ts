import { site } from "./site";

// From then on the token is in this tab's history, where the script would come across it
let hasShownToken = false;

interface AnalyticsScript {
	src: string;
	defer: boolean;
	"data-cf-beacon": string;
}

/** Cloudflare Web Analytics, for the root route's head: never where a token is in the address (D74). */
export function analyticsScripts(hasToken: boolean): AnalyticsScript[] {
	if (hasToken) {
		// Not on the Worker, where this module serves everyone
		if (typeof document !== "undefined") hasShownToken = true;
		return [];
	}
	if (!site.cfBeaconToken || hasShownToken) return [];
	return [
		{
			src: "https://static.cloudflareinsights.com/beacon.min.js",
			defer: true,
			"data-cf-beacon": JSON.stringify({ token: site.cfBeaconToken }),
		},
	];
}
