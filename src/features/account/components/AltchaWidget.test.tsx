import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AltchaWidget } from "./AltchaWidget";

const NOW = Date.parse("2027-02-01T12:00:00Z");
const MINUTE = 60_000;

/** Solves every challenge after 300 ms, in place of the real proof of work. */
class FakeWorker extends EventTarget {
	timer: ReturnType<typeof setTimeout> | undefined;

	postMessage({ type }: { type?: string }) {
		clearTimeout(this.timer);
		const isAborted = type === "abort";
		const data = isAborted ? null : { counter: 1, derivedKey: "x", time: 1 };
		this.timer = setTimeout(
			() => this.dispatchEvent(new MessageEvent("message", { data })),
			isAborted ? 5 : 300,
		);
	}

	terminate() {
		clearTimeout(this.timer);
	}
}

const onPayload = vi.fn();
const fetchChallenge = vi.fn();

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const hasSolution = () => typeof onPayload.mock.lastCall?.[0] === "string";

async function focus() {
	act(() => {
		screen.getByRole("textbox").blur();
		screen.getByRole("textbox").focus();
	});
	await pass(3000);
}

/** The real widget in a form with one field, on a device whose clock is `clockAhead` ms fast. */
async function open({ startsAtOnce = false, clockAhead = 0 } = {}) {
	fetchChallenge.mockImplementation(async () =>
		Response.json({
			parameters: {
				algorithm: "PBKDF2/SHA-256",
				nonce: "a",
				salt: "b",
				cost: 1,
				keyLength: 32,
				keyPrefix: "00",
				expiresAt: (Date.now() - clockAhead + 15 * MINUTE) / 1000,
			},
			signature: "s",
		}),
	);
	render(
		<form>
			<input />
			<AltchaWidget onPayload={onPayload} startsAtOnce={startsAtOnce} />
		</form>,
	);
	await act(() => vi.dynamicImportSettled());
	globalThis.$altcha.algorithms.set(
		"PBKDF2/SHA-256",
		() => new FakeWorker() as unknown as Worker,
	);
	await pass(3000);
}

describe("AltchaWidget", () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: NOW });
		onPayload.mockReset();
		fetchChallenge.mockReset();
		vi.stubGlobal("fetch", fetchChallenge);
		vi.stubGlobal("isSecureContext", true);
	});
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	it("solves its challenge once the form is focused", async () => {
		await open();
		expect(fetchChallenge).not.toHaveBeenCalled();
		await focus();
		expect(hasSolution()).toBe(true);
	});

	it("solves it right away when told to", async () => {
		await open({ startsAtOnce: true });
		expect(hasSolution()).toBe(true);
	});

	it.each([
		true,
		false,
	])("takes an expired solution back and solves a new one at the next focus (startsAtOnce: %s)", async (startsAtOnce) => {
		await open({ startsAtOnce });
		await focus();
		await pass(16 * MINUTE);
		expect(hasSolution()).toBe(false);

		await focus();
		expect(hasSolution()).toBe(true);
		expect(fetchChallenge).toHaveBeenCalledTimes(2);
	});

	it.each([
		true,
		false,
	])("solves a new one after the browser has brought the page back (startsAtOnce: %s)", async (startsAtOnce) => {
		await open({ startsAtOnce });
		await focus();
		act(() => {
			window.dispatchEvent(
				new PageTransitionEvent("pageshow", { persisted: true }),
			);
		});
		await pass(100);
		expect(hasSolution()).toBe(false);

		await focus();
		expect(hasSolution()).toBe(true);
	});

	it("solves on a device whose clock says that every challenge has expired", async () => {
		await open({ startsAtOnce: true, clockAhead: 60 * MINUTE });
		expect(hasSolution()).toBe(true);
	});
});
