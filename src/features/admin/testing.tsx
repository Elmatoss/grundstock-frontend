import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, Suspense, useSyncExternalStore } from "react";
import { vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import type { Edition } from "./api/editions";
import type { Product, SellableProduct, ShiftCoverage } from "./api/products";
import type { Shift, ShiftType } from "./api/shifts";
import type { Team } from "./api/teams";

// Test data and stand-ins only
export const NOW = Date.parse("2027-02-01T12:00:00Z");

const CREATED_AT = "2026-10-01T12:00:00.000Z";
const text = (de: string, en: string) => ({ de, en });

export const EDITION: Edition = {
	id: "11111111-1111-4111-8111-111111111111",
	year: 2027,
	startsAt: "2027-08-12T14:00:00.000Z",
	endsAt: "2027-08-15T16:00:00.000Z",
	publishedAt: CREATED_AT,
	createdAt: CREATED_AT,
};
export const PAST_EDITION: Edition = {
	...EDITION,
	id: "11111111-1111-4111-8111-222222222222",
	year: 2026,
	startsAt: "2026-08-13T14:00:00.000Z",
	endsAt: "2026-08-16T16:00:00.000Z",
};
export const HIDDEN_EDITION: Edition = {
	...EDITION,
	id: "11111111-1111-4111-8111-333333333333",
	year: 2028,
	startsAt: "2028-08-10T14:00:00.000Z",
	endsAt: "2028-08-13T16:00:00.000Z",
	publishedAt: null,
};

export const BAR: Team = {
	id: "22222222-2222-4222-8222-111111111111",
	slug: "bar",
	name: text("Bar", "Bar crew"),
	description: null,
	archivedAt: null,
	createdAt: CREATED_AT,
};
export const KITCHEN: Team = {
	...BAR,
	id: "22222222-2222-4222-8222-222222222222",
	slug: "kitchen",
	name: text("Küche", "Kitchen"),
};
export const OLD_TEAM: Team = {
	...BAR,
	id: "22222222-2222-4222-8222-333333333333",
	slug: "garderobe",
	name: text("Garderobe", "Cloakroom"),
	archivedAt: CREATED_AT,
};

export const SERVING: ShiftType = {
	id: "33333333-3333-4333-8333-111111111111",
	editionId: EDITION.id,
	teamId: BAR.id,
	name: text("Ausschank", "Serving"),
	description: text("Getränke ausgeben", "Hand out drinks"),
	requirement: "standard",
};
export const COOKING: ShiftType = {
	...SERVING,
	id: "33333333-3333-4333-8333-222222222222",
	teamId: KITCHEN.id,
	name: text("Kochen", "Cooking"),
	description: null,
	requirement: "mittelgschaftler",
};

/** 18:00 to 22:00 in Berlin. */
export const EVENING: Shift = {
	id: "44444444-4444-4444-8444-111111111111",
	shiftTypeId: SERVING.id,
	startsAt: "2027-08-12T16:00:00.000Z",
	endsAt: "2027-08-12T20:00:00.000Z",
	capacity: 5,
	taken: 2,
};

/** Two tiers and a rest; on sale from December to the festival's start. */
export const FESTIVAL_TICKET: SellableProduct = {
	id: "55555555-5555-4555-8555-111111111111",
	editionId: EDITION.id,
	kind: "ticket",
	name: text("Festivalticket", "Festival ticket"),
	description: text("Mit einer Schicht", "With one shift"),
	vatRateBp: 700,
	capacity: 500,
	saleStartsAt: "2026-11-30T23:00:00.000Z",
	saleEndsAt: "2027-08-12T12:00:00.000Z",
	hidden: false,
	maxPerOrder: 4,
	shiftRequirement: "standard",
	position: 1,
	prices: [
		{ priceCents: 8000, quantity: 150 },
		{ priceCents: 10050, quantity: 200 },
		{ priceCents: 12000, quantity: null },
	],
	sold: 120,
	held: 3,
};
/** Nobody has ordered it yet. */
export const SHUTTLE: SellableProduct = {
	...FESTIVAL_TICKET,
	id: "55555555-5555-4555-8555-222222222222",
	kind: "shuttle",
	name: text("Shuttle hin", "Shuttle there"),
	description: null,
	vatRateBp: 1900,
	capacity: 50,
	shiftRequirement: "none",
	position: 2,
	prices: [{ priceCents: 1000, quantity: null }],
	sold: 0,
	held: 0,
};
export const ARTIST_TICKET: SellableProduct = {
	...SHUTTLE,
	id: "55555555-5555-4555-8555-333333333333",
	kind: "ticket",
	name: text("Künstlerticket", "Artist ticket"),
	vatRateBp: 700,
	capacity: null,
	hidden: true,
	maxPerOrder: 1,
	position: 3,
	prices: [{ priceCents: 0, quantity: null }],
};

/** What the API lists from now on; null fails with a 503. */
export const says = {
	editions: [] as Edition[] | null,
	teams: [] as Team[] | null,
	types: [] as ShiftType[] | null,
	shifts: [] as Shift[] | null,
	products: [] as Product[] | null,
	coverage: [] as ShiftCoverage[],
	role: "admin",
};

export function resetSays() {
	says.editions = [PAST_EDITION, EDITION, HIDDEN_EDITION];
	says.teams = [BAR, OLD_TEAM, KITCHEN];
	says.types = [SERVING, COOKING];
	says.shifts = [EVENING];
	says.products = [FESTIVAL_TICKET, SHUTTLE, ARTIST_TICKET];
	says.coverage = [
		{ requirement: "standard", ticketsLeft: 377, freePlaces: 300 },
		{ requirement: "mittelgschaftler", ticketsLeft: null, freePlaces: 40 },
	];
	says.role = "admin";
}

export function ok(data?: unknown, status = 200) {
	return { data, response: new Response(null, { status }) };
}

export function refused(
	status: number,
	errorCode: string,
	paths: string[] = [],
) {
	return {
		error: { errorCode, errors: paths.map((path) => ({ path, expected: "" })) },
		response: new Response(null, { status }),
	};
}

/** The answer never came. */
export const lost = () => Promise.reject(new TypeError("Failed to fetch"));

export async function answerGet(
	path: string,
	init?: { params?: { path?: { id?: string } } },
) {
	const listed = (list: unknown[] | null) =>
		// New objects each time, as from the API
		list ? ok(structuredClone(list)) : refused(503, "UNAVAILABLE");
	const editionId = init?.params?.path?.id;
	switch (path) {
		case "/edition":
			return listed(says.editions);
		case "/team":
			return listed(says.teams);
		case "/edition/{id}/shift-type":
			return listed(
				says.types?.filter((type) => type.editionId === editionId) ?? null,
			);
		case "/edition/{id}/shift":
			return listed(editionId === EDITION.id ? says.shifts : []);
		case "/edition/{id}/product":
			if (!says.products) return refused(503, "UNAVAILABLE");
			return ok(
				structuredClone({
					products: editionId === EDITION.id ? says.products : [],
					shiftCoverage: says.coverage,
				}),
			);
		case "/account":
			return ok({ id: "a", email: "admin@example.com", role: says.role });
		default:
			throw new Error(`unexpected GET ${path}`);
	}
}

let search: Record<string, unknown> = {};
const listeners = new Set<() => void>();

/** Changes the address's search params, as a link would. */
export function goTo(next: Record<string, unknown>) {
	search = next;
	for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};
const navigate = ({ search: next }: { search: Record<string, unknown> }) =>
	goTo(next);

export const fakeRouter = {
	getRouteApi: () => ({
		useSearch: () => useSyncExternalStore(subscribe, () => search),
		useNavigate: () => navigate,
	}),
	Link: ({
		to,
		search: params,
		children,
		...props
	}: {
		to: string;
		search?: Record<string, unknown>;
		children: ReactNode;
	}) => (
		<a href={`${to}?${JSON.stringify(params ?? {})}`} {...props}>
			{children}
		</a>
	),
};

export const pass = (ms = 10) => act(() => vi.advanceTimersByTimeAsync(ms));

/** The page as an admin sees it, with the app's own query client: a new one, or that of an earlier page. */
export async function open(
	page: ReactNode,
	queryClient = getContext().queryClient,
) {
	queryClient.setDefaultOptions({ queries: { retry: false } });
	const view = render(
		<QueryClientProvider client={queryClient}>
			<Suspense>{page}</Suspense>
		</QueryClientProvider>,
	);
	await pass();
	return { ...view, queryClient };
}

export const button = (name: string) => screen.getByRole("button", { name });
export const field = (name: string) =>
	screen.getByLabelText<HTMLInputElement>(name);

export async function click(name: string) {
	fireEvent.click(button(name));
	await pass();
}

export function type(name: string, value: string) {
	fireEvent.change(field(name), { target: { value } });
}

/** The fields that are marked as wrong, by label. */
export function marked() {
	return [...document.querySelectorAll("[aria-invalid=true]")].map(
		(input) =>
			input.getAttribute("aria-label") ??
			document.querySelector(`label[for="${input.id}"]`)?.textContent,
	);
}
