import type { Strings } from "altcha/types";
import type {} from "altcha/types/react";
import { useEffect, useRef, useState } from "react";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";

// The widget has no fallback for a missing string, so every one it knows is
// here, from Paraglide. The code-challenge ones only show with ALTCHA's hosted
// Sentinel, which the backend doesn't use, but an empty label is worse.
function strings() {
	return {
		ariaLinkLabel: m.altcha_aria_link_label(),
		cancel: m.altcha_cancel(),
		enterCode: m.altcha_enter_code(),
		enterCodeAria: m.altcha_enter_code_aria(),
		enterCodeFromImage: m.altcha_enter_code_from_image(),
		error: m.altcha_error(),
		expired: m.altcha_expired(),
		footer: "ALTCHA",
		getAudioChallenge: m.altcha_get_audio_challenge(),
		label: m.altcha_label(),
		loading: m.altcha_loading(),
		reload: m.altcha_reload(),
		verify: m.altcha_verify(),
		verificationRequired: m.altcha_verification_required(),
		verified: m.altcha_verified(),
		verifying: m.altcha_verifying(),
		waitAlert: m.altcha_wait_alert(),
	} satisfies Strings & Record<string, string>;
}

interface AltchaWidgetProps {
	/** The solution to send as `altcha`, or null until there is one (again). */
	onPayload: (payload: string | null) => void;
	/** Solves right away instead of with the form's first focus. */
	startsAtOnce?: boolean;
}

/**
 * ALTCHA's proof of work against bots, self-hosted: the challenge comes from
 * the API, no third party is asked. A solution is good for one request, so the
 * parent remounts this (a new `key`) after every failed submit.
 */
export function AltchaWidget({
	onPayload,
	startsAtOnce = false,
}: AltchaWidgetProps) {
	const ref = useRef<HTMLElementTagNameMap["altcha-widget"]>(null);
	// The custom element touches `window` when its module loads: browser only
	const [defined, setDefined] = useState(false);
	const [auto, setAuto] = useState<"onload" | "onfocus">(
		startsAtOnce ? "onload" : "onfocus",
	);

	useEffect(() => {
		let cancelled = false;
		import("altcha").then(() => {
			if (cancelled) return;
			globalThis.$altcha.i18n.set(getLocale(), strings());
			setDefined(true);
		});
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		const widget = ref.current;
		if (!defined || !widget) return;
		let isSolved = false;
		const onStateChange = (event: Event) => {
			const { state, payload } = (
				event as CustomEvent<{ state: string; payload?: string }>
			).detail;
			onPayload(state === "verified" && payload ? payload : null);
			// After 15 minutes. It would stay like that; reset, the next focus solves a new one.
			// On a device whose clock is ahead it expires while it's being solved: that goes on
			if (state === "expired" && isSolved) widget.reset();
			isSolved = state === "verified";
			// "onload" is for the first one: only "onfocus" solves another after a reset,
			// which altcha also does when the browser brings the page back
			if (isSolved) setAuto("onfocus");
		};
		widget.addEventListener("statechange", onStateChange);
		return () => widget.removeEventListener("statechange", onStateChange);
	}, [defined, onPayload]);

	if (!defined) {
		return (
			<div
				aria-hidden="true"
				className="h-[66px] animate-pulse rounded-xs border border-input bg-night/60"
			/>
		);
	}

	return (
		<altcha-widget
			ref={ref}
			challenge={`${import.meta.env.VITE_API_URL}/altcha/challenge`}
			language={getLocale()}
			// Starts solving once the form is focused, so it's done by the time
			// the address is typed
			auto={auto}
			configuration={JSON.stringify({ hideLogo: true, hideFooter: true })}
			style={{
				"--altcha-max-width": "100%",
				"--altcha-border-radius": "2px",
				"--altcha-border-color": "var(--input)",
				"--altcha-color-base":
					"color-mix(in oklab, var(--night) 60%, transparent)",
				"--altcha-color-base-content": "var(--moon)",
				"--altcha-color-primary": "var(--glow)",
				"--altcha-color-primary-content": "var(--night)",
				"--altcha-color-success": "var(--glow)",
				"--altcha-color-success-content": "var(--night)",
				"--altcha-color-error": "var(--destructive)",
				"--altcha-color-error-content": "var(--moon)",
			}}
		/>
	);
}
