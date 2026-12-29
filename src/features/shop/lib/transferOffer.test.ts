import { describe, expect, it } from "vitest";
import type { EditionAnswer } from "../types";
import { isTransferOffered } from "./transferOffer";

const HOUR = 3_600_000;
const SERVER_TIME = Date.parse("2027-07-01T12:00:00Z");
// The device's clock is an hour behind
const RECEIVED_AT = SERVER_TIME - HOUR;

function answered(transferEndsAt: string | null): EditionAnswer {
	return {
		edition: {
			year: 2027,
			startsAt: "2027-08-12T14:00:00.000Z",
			endsAt: "2027-08-15T16:00:00.000Z",
			transferEndsAt,
			shop: { state: "open", opensAt: null },
		},
		serverTime: SERVER_TIME,
		receivedAt: RECEIVED_AT,
	};
}

describe("isTransferOffered", () => {
	it("ends with the edition's date, by the server's clock", () => {
		const answer = answered("2027-07-01T13:00:00.000Z");

		expect(isTransferOffered(answer, null)).toBe(true);
		expect(isTransferOffered(answer, RECEIVED_AT + HOUR - 1)).toBe(true);
		expect(isTransferOffered(answer, RECEIVED_AT + HOUR)).toBe(false);
	});

	it("isn't there without a date, an edition or an answer", () => {
		expect(isTransferOffered(answered(null), null)).toBe(false);
		expect(isTransferOffered(null, null)).toBe(false);
		expect(isTransferOffered(undefined, null)).toBe(false);
	});
});
