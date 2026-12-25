import { describe, expect, it } from "vitest";
import { Route } from "#/routes/bestellung";

interface Head {
	meta: Record<string, string>[];
	links: unknown[];
}

describe("the order route", () => {
	it("keeps its address out of search engines and referrers", () => {
		// It takes no arguments, so the address with the token can't get into it
		const head = Route.options.head as unknown as () => Head;
		const { meta, links } = head();

		expect(meta).toContainEqual({ name: "robots", content: "noindex" });
		expect(meta).toContainEqual({ name: "referrer", content: "strict-origin" });
		expect(links).toEqual([]);
		expect(meta.find(({ property }) => property === "og:url")?.content).toMatch(
			/\/bestellung$/,
		);
	});
});
