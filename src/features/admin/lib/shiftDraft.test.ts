import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	readDraft,
	removeDraft,
	type ShiftDraft,
	writeDraft,
} from "./shiftDraft";

const DRAFT: ShiftDraft = {
	capacity: "4",
	rows: [{ id: 1, date: "2027-08-12", from: "18:00", to: "" }],
};
const PLACE = { editionId: "e1", shiftTypeId: "t1" };

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("the shift draft", () => {
	it("is back for its edition and shift type only", () => {
		writeDraft(PLACE, DRAFT);
		expect(readDraft(PLACE)).toEqual(DRAFT);
		expect(readDraft({ ...PLACE, editionId: "e2" })).toBeNull();
		expect(readDraft({ ...PLACE, shiftTypeId: "t2" })).toBeNull();
	});

	it("goes with its last row", () => {
		writeDraft(PLACE, DRAFT);
		writeDraft(PLACE, { ...DRAFT, rows: [] });
		expect(sessionStorage).toHaveLength(0);
	});

	it("leaves the other shift types' alone", () => {
		const other = { ...PLACE, shiftTypeId: "t2" };
		writeDraft(PLACE, DRAFT);
		writeDraft(other, { ...DRAFT, rows: [] });
		removeDraft(other);
		expect(readDraft(PLACE)).toEqual(DRAFT);
	});

	it.each(["not json", "null", '{"capacity":"4"}'])("ignores %s", (broken) => {
		sessionStorage.setItem("gs_admin_shifts:e1:t1", broken);
		expect(readDraft(PLACE)).toBeNull();
	});

	it("does without a browser's storage", () => {
		const forbidden = () => {
			throw new DOMException("denied", "SecurityError");
		};
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(forbidden);
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(forbidden);
		expect(() => writeDraft(PLACE, DRAFT)).not.toThrow();
		expect(readDraft(PLACE)).toBeNull();
	});
});
