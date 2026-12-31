import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, Suspense, useSyncExternalStore } from "react";
import { vi } from "vitest";
import { getContext } from "#/integrations/tanstack-query/root-provider";
import type { Edition } from "./api/editions";
import type { Invitation } from "./api/invitations";
import type { UndeliveredMail } from "./api/mails";
import type { Order, OrderMail, OrderSummary } from "./api/orders";
import type { Product, SellableProduct, ShiftCoverage } from "./api/products";
import type { EditionSales, ProductSales } from "./api/sales";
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
	transferEndsAt: null,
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

/** For a Mittelgschaftler with a shift of theirs. */
export const HALF_PRICE_TICKET: SellableProduct = {
	...ARTIST_TICKET,
	id: "55555555-5555-4555-8555-555555555555",
	name: text("Mittelgschaftler-Ticket", "Mittelgschaftler ticket"),
	shiftRequirement: "mittelgschaftler",
	position: 4,
	prices: [{ priceCents: 5000, quantity: null }],
};
/** 08:00 to 16:00 in Berlin. */
export const COOKING_DAY: Shift = {
	id: "44444444-4444-4444-8444-222222222222",
	shiftTypeId: COOKING.id,
	startsAt: "2027-08-13T06:00:00.000Z",
	endsAt: "2027-08-13T14:00:00.000Z",
	capacity: 3,
	taken: 1,
};

/** Open until 1 March, 13:00 in Berlin. */
export const INVITATION: Invitation = {
	id: "bbbbbbbb-bbbb-4bbb-8bbb-111111111111",
	invitee: {
		userId: "77777777-7777-4777-8777-222222222222",
		firstName: "Mara",
		lastName: "Mittel",
		email: "mara@example.com",
	},
	product: { id: HALF_PRICE_TICKET.id, name: HALF_PRICE_TICKET.name },
	shift: {
		id: COOKING_DAY.id,
		name: COOKING.name,
		startsAt: COOKING_DAY.startsAt,
		endsAt: COOKING_DAY.endsAt,
	},
	state: "open",
	expiresAt: "2027-03-01T12:00:00.000Z",
	transferDueDate: null,
	note: "Küche seit 2019",
	createdAt: "2027-01-20T09:00:00.000Z",
};

/** One festival ticket with a shift for somebody else, one without for the buyer; nothing paid yet. */
export const OPEN_ORDER: Order = {
	id: "66666666-6666-4666-8666-111111111111",
	editionId: EDITION.id,
	reference: "GS27-7KQ4M9",
	status: "awaiting_payment",
	buyer: {
		userId: "77777777-7777-4777-8777-111111111111",
		firstName: "Bea",
		lastName: "Beispiel",
		email: "bea@example.com",
	},
	totalCents: 12_500,
	reservedUntil: "2027-02-01T12:20:00.000Z",
	transferDueDate: null,
	invitationId: null,
	createdAt: "2027-02-01T11:50:30.000Z",
	lines: [
		{
			productId: FESTIVAL_TICKET.id,
			productName: FESTIVAL_TICKET.name,
			unitPriceCents: 8000,
			vatRateBp: 700,
			holders: [
				{
					firstName: "Hanno",
					lastName: "Halter",
					email: "hanno@example.com",
					shift: {
						id: EVENING.id,
						name: SERVING.name,
						startsAt: EVENING.startsAt,
						endsAt: EVENING.endsAt,
					},
					ticket: null,
				},
			],
		},
		{
			productId: "55555555-5555-4555-8555-444444444444",
			productName: text("Tagesticket", "Day ticket"),
			unitPriceCents: 4500,
			vatRateBp: 700,
			holders: [
				{
					firstName: "Bea",
					lastName: "Beispiel",
					email: null,
					shift: null,
					ticket: null,
				},
			],
		},
	],
	payments: [],
	history: [
		{
			status: "awaiting_payment",
			buyerChanged: false,
			changedAt: "2027-02-01T11:50:30.000Z",
			changedBy: null,
		},
	],
	mails: [],
};

/** `OPEN_ORDER` while the money for it is awaited by bank transfer. */
export const TRANSFER_ORDER: Order = {
	...OPEN_ORDER,
	reservedUntil: "2027-02-24T11:51:00.000Z",
	transferDueDate: "2027-02-15",
	payments: [
		{
			id: "99999999-9999-4999-8999-555555555555",
			method: "mollie",
			status: "open",
			amountCents: 12_500,
			paidAt: null,
			dueDate: "2027-02-15",
			refunds: [],
		},
	],
};

/** What the buyer and the holder got when the order was paid; the holder's came back. */
export const CONFIRMATION: OrderMail = {
	id: "aaaaaaaa-aaaa-4aaa-8aaa-111111111111",
	template: "order-confirmation",
	recipient: "bea@example.com",
	progress: "delivered",
	progressedAt: "2027-02-01T12:01:00.000Z",
	reason: null,
};
export const HOLDER_MAIL: OrderMail = {
	id: "aaaaaaaa-aaaa-4aaa-8aaa-222222222222",
	template: "ticket-holder",
	recipient: "hanno@example.com",
	progress: "bounced",
	progressedAt: "2027-02-01T12:02:00.000Z",
	reason: "550 5.1.1 <hanno@example.com>: user unknown",
};

export const UNDELIVERED: UndeliveredMail = {
	id: HOLDER_MAIL.id,
	template: HOLDER_MAIL.template,
	recipient: HOLDER_MAIL.recipient,
	kind: "bounced",
	undeliveredAt: HOLDER_MAIL.progressedAt,
	reason: HOLDER_MAIL.reason,
	order: { id: OPEN_ORDER.id, reference: OPEN_ORDER.reference },
};

const CODES = ["7KQ4M9XR2TPA", "B3WN8HCD5EFG"];

/** `OPEN_ORDER` once an admin has recorded its payment. */
export const PAID_ORDER: Order = {
	...OPEN_ORDER,
	status: "paid",
	lines: OPEN_ORDER.lines.map((line, index) => ({
		...line,
		holders: line.holders.map((holder) => ({
			...holder,
			ticket: {
				id: `88888888-8888-4888-8888-00000000000${index}`,
				code: CODES[index] ?? "",
				status: "valid" as const,
			},
		})),
	})),
	payments: [
		{
			id: "99999999-9999-4999-8999-111111111111",
			method: "manual",
			status: "paid",
			amountCents: 12_500,
			paidAt: "2027-02-01T12:00:00.000Z",
			dueDate: null,
			refunds: [],
		},
	],
	history: [
		...OPEN_ORDER.history,
		{
			status: "paid",
			buyerChanged: false,
			changedAt: "2027-02-01T12:00:00.000Z",
			changedBy: {
				userId: "77777777-7777-4777-8777-999999999999",
				firstName: "Ada",
				lastName: "Admin",
			},
		},
	],
	mails: [CONFIRMATION, HOLDER_MAIL],
};

export function summaryOf({
	editionId: _editionId,
	lines: _lines,
	payments: _payments,
	history: _history,
	mails: _mails,
	invitationId: _invitationId,
	...summary
}: Order): OrderSummary {
	return summary;
}

/** 100 sold on 28 January and 22 on the 30th, of which 2 were refunded later. */
export const FESTIVAL_SALES: ProductSales = {
	id: FESTIVAL_TICKET.id,
	kind: "ticket",
	name: FESTIVAL_TICKET.name,
	hidden: false,
	capacity: 500,
	sold: 120,
	revenueCents: 960_000,
	refunded: 2,
	refundedCents: 16_000,
	held: 3,
	tiers: [
		{ priceCents: 8000, quantity: 150, sold: 120, held: 3 },
		{ priceCents: 10_050, quantity: 200, sold: 0, held: 0 },
		{ priceCents: 12_000, quantity: null, sold: 0, held: 0 },
	],
	days: [
		{
			date: "2027-01-28",
			sold: 100,
			revenueCents: 800_000,
			refunded: 0,
			refundedCents: 0,
		},
		{
			date: "2027-01-30",
			sold: 20,
			revenueCents: 160_000,
			refunded: 2,
			refundedCents: 16_000,
		},
	],
};
/** Hidden, and nobody has ordered it yet. */
export const ARTIST_SALES: ProductSales = {
	id: ARTIST_TICKET.id,
	kind: "ticket",
	name: ARTIST_TICKET.name,
	hidden: true,
	capacity: null,
	sold: 0,
	revenueCents: 0,
	refunded: 0,
	refundedCents: 0,
	held: 0,
	tiers: [{ priceCents: 0, quantity: null, sold: 0, held: 0 }],
	days: [],
};

/** What the API lists from now on; null fails with a 503. */
export const says = {
	editions: [] as Edition[] | null,
	teams: [] as Team[] | null,
	types: [] as ShiftType[] | null,
	shifts: [] as Shift[] | null,
	products: [] as Product[] | null,
	coverage: [] as ShiftCoverage[],
	/** Of `EDITION`, the newest first. */
	orders: [] as Order[] | null,
	/** The undelivered ones, the latest first. */
	mails: [] as UndeliveredMail[] | null,
	/** Of `EDITION`, the newest first. */
	invitations: [] as Invitation[] | null,
	/** Of `EDITION`. */
	sales: null as EditionSales | null,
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
	says.orders = [OPEN_ORDER];
	says.mails = [UNDELIVERED];
	says.invitations = [INVITATION];
	says.sales = {
		products: [FESTIVAL_SALES, ARTIST_SALES],
		partlyRefundedCents: 4000,
	};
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

interface GetInit {
	params?: {
		path?: { id?: string };
		query?: {
			offset?: number;
			limit?: number;
			search?: string;
			openTransfer?: boolean;
		};
	};
}

/** The page asked for, of the orders with this reference or address, or that wait for a transfer. */
function orderPage(orders: Order[], { params }: GetInit = {}) {
	const {
		offset = 0,
		limit = 10,
		search: wanted,
		openTransfer,
	} = params?.query ?? {};
	const found = orders.filter(
		({ reference, buyer, lines, transferDueDate }) =>
			(!openTransfer || transferDueDate !== null) &&
			(!wanted ||
				reference === wanted.toUpperCase() ||
				buyer.email === wanted ||
				lines.some(({ holders }) => holders.some((h) => h.email === wanted))),
	);
	return {
		data: found.slice(offset, offset + limit).map(summaryOf),
		meta: { offset, limit, totalCount: found.length },
	};
}

export async function answerGet(path: string, init?: GetInit) {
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
		case "/edition/{id}/order":
			if (!says.orders) return refused(503, "UNAVAILABLE");
			return ok(
				structuredClone(
					orderPage(editionId === EDITION.id ? says.orders : [], init),
				),
			);
		case "/edition/{id}/invitation":
			return listed(
				says.invitations && editionId !== EDITION.id ? [] : says.invitations,
			);
		case "/edition/{id}/sales":
			if (!says.sales) return refused(503, "UNAVAILABLE");
			return ok(
				structuredClone(
					editionId === EDITION.id
						? says.sales
						: { products: [], partlyRefundedCents: 0 },
				),
			);
		case "/order/{id}": {
			if (!says.orders) return refused(503, "UNAVAILABLE");
			const order = says.orders.find(({ id }) => id === init?.params?.path?.id);
			return order ? ok(structuredClone(order)) : refused(404, "NOT_FOUND");
		}
		case "/mail": {
			if (!says.mails) return refused(503, "UNAVAILABLE");
			const { offset = 0, limit = 10 } = init?.params?.query ?? {};
			return ok(
				structuredClone({
					data: says.mails.slice(offset, offset + limit),
					meta: { offset, limit, totalCount: says.mails.length },
				}),
			);
		}
		case "/account":
			return ok({ id: "a", email: "admin@example.com", role: says.role });
		default:
			throw new Error(`unexpected GET ${path}`);
	}
}

let search: Record<string, unknown> = {};
/** The parts of the address that a page takes, `orderId` for one. */
export const pathParams: Record<string, string> = {};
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
		useParams: () => pathParams,
	}),
	Link: ({
		to,
		params = {},
		search: searchParams,
		hash,
		hashScrollIntoView: _hashScrollIntoView,
		children,
		...props
	}: {
		to: string;
		params?: Record<string, string>;
		search?: Record<string, unknown>;
		hash?: string;
		hashScrollIntoView?: unknown;
		children: ReactNode;
	}) => (
		<a
			href={`${to.replace(/\$(\w+)/g, (_, name) => params[name] ?? "")}?${JSON.stringify(searchParams ?? {})}${hash ? `#${hash}` : ""}`}
			{...props}
		>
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
