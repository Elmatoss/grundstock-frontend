import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("#/lib/site", async (importActual) => {
	const { site } = await importActual<typeof import("./site")>();
	return { site: { ...site, cfBeaconToken: "beacon-token" } };
});
vi.mock("#/lib/sanity", async (importActual) => ({
	...(await importActual<typeof import("./sanity")>()),
	sanityFetch: async (query: string) =>
		query.includes("siteSettings") ? null : [],
}));

const TOKEN = "secret-token";
const ORDER = `/bestellung?reference=GS27-VERA02&token=${TOKEN}`;
const TICKET = `/ticket?token=${TOKEN}`;
// Every page that a link with a token leads to
const PAGES = [
	ORDER,
	TICKET,
	`/tickets/einladung?token=${TOKEN}`,
	`/konto/registrierung-bestaetigen?token=${TOKEN}`,
	`/konto/anmeldelink?token=${TOKEN}`,
	`/konto/email-bestaetigen?token=${TOKEN}`,
	`/konto/passwort-zuruecksetzen?token=${TOKEN}`,
];
const REFERRER = { name: "referrer", content: "strict-origin" };

type Router = ReturnType<typeof import("#/router").getRouter>;

function headOf(router: Router) {
	const { matches } = router.state;
	return {
		// A route's id marks the layout it leaves out with an underscore
		page: matches.at(-1)?.routeId.replace("_/", "/"),
		meta: matches.flatMap(({ meta }) => meta ?? []),
		links: matches.flatMap(({ links }) => links ?? []),
		scripts: matches.flatMap(({ headScripts }) => headScripts ?? []),
	};
}

async function open(address: string) {
	window.history.replaceState(null, "", address);
	const { getRouter } = await import("#/router");
	const router = getRouter();
	await router.load();
	return router;
}

describe("a page with a token in its address", () => {
	beforeEach(() => {
		vi.resetModules();
	});
	afterEach(() => {
		window.history.replaceState(null, "", "/");
	});

	it.each([
		...PAGES,
		...PAGES.map((page) => `/en${page}`),
	])("stays out of analytics, referrers and search engines: %s", async (address) => {
		const head = headOf(await open(address));

		expect(head.page).toContain(
			address.replace(/^\/en/, "").replace(/\?.*/, ""),
		);
		expect(head.scripts).toEqual([]);
		expect(head.meta).toContainEqual(REFERRER);
		expect(head.meta).toContainEqual({ name: "robots", content: "noindex" });
		expect(JSON.stringify([head.meta, head.links])).not.toContain(TOKEN);
	});

	it("counts even when the token is one the page can't use", async () => {
		const head = headOf(await open(`/ticket?token=${"x".repeat(129)}`));

		expect(head.scripts).toEqual([]);
		expect(head.meta).toContainEqual(REFERRER);
	});

	it("keeps the script away from the pages after it", async () => {
		const router = await open(TICKET);
		await router.navigate({ to: "/anreise" });

		const head = headOf(router);
		expect(head.page).toBe("/anreise");
		expect(head.scripts).toEqual([]);
	});

	it("is the only kind that goes without the script", async () => {
		const head = headOf(await open("/anreise"));

		expect(head.scripts).toHaveLength(1);
		expect(head.meta).not.toContainEqual(REFERRER);
	});
});
