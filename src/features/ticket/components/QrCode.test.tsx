import { cleanup, render, screen } from "@testing-library/react";
import { encode } from "uqr";
import { afterEach, describe, expect, it } from "vitest";
import { QrCode } from "./QrCode";

/** The modules the path draws, row by row. */
function drawn(svg: Element) {
	const size = Number(svg.getAttribute("viewBox")?.split(" ")[2]);
	const rows = Array.from({ length: size }, () => Array(size).fill(false));
	const path = svg.querySelector("path")?.getAttribute("d") ?? "";
	for (const [, x, y] of path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
		rows[Number(y)][Number(x)] = true;
	}
	return rows;
}

describe("QrCode", () => {
	afterEach(cleanup);

	it("draws the code black on white, with four modules of quiet zone", () => {
		render(<QrCode value="VERA00000001" label="The code" />);
		const svg = screen.getByRole("img", { name: "The code" });
		const ground = svg.querySelector("rect");
		const rows = drawn(svg);

		expect(ground?.getAttribute("fill")).toBe("#fff");
		expect(ground?.getAttribute("width")).toBe(String(rows.length));
		expect(svg.querySelector("path")?.getAttribute("fill")).toBe("#000");
		expect(rows).toEqual(encode("VERA00000001", { ecc: "Q", border: 4 }).data);
		// 21 modules, the smallest there is, so each one is as large as can be
		expect(rows).toHaveLength(21 + 2 * 4);
		for (const edge of [rows.slice(0, 4), rows.slice(-4)]) {
			expect(edge.flat()).not.toContain(true);
		}
		for (const row of rows) {
			expect([...row.slice(0, 4), ...row.slice(-4)]).not.toContain(true);
		}
	});
});
