import type { Edition } from "../api/editions";
import type { Product, ProductBody, SellableProduct } from "../api/products";
import { readDateTimeField, toDateTimeField } from "./dateTimeField";
import { readEuros, toEuroField } from "./euros";
import { readTexts, type TextsInput, textsOf } from "./texts";

export type ProductKind = ProductBody["kind"];
type ShiftRequirement = ProductBody["shiftRequirement"];

/** What the API takes. */
export const MAX_TIERS = 10;
export const MAX_QUANTITY = 100_000;
export const MAX_PER_ORDER = 10;
export const MAX_POSITION = 1000;
const MAX_PRICE_CENTS = 1_000_000;

/** In basis points. */
export const VAT_RATES = [700, 1900];
const USUAL_VAT_RATE = {
	ticket: 700,
	shuttle: 1900,
} satisfies Record<ProductKind, number>;

export interface TierInput {
	/** Only this form's, to tell the tiers apart. */
	id: number;
	/** In euros. */
	price: string;
	/** Empty for whatever is left. */
	quantity: string;
}

/** A product as it's typed. */
export interface ProductInput {
	kind: ProductKind;
	/** Empty until one is picked. A shuttle takes none, whatever this says. */
	requirement: ShiftRequirement | "";
	texts: TextsInput;
	/** Null until one is picked: the usual one of its kind. */
	vatRateBp: number | null;
	/** Empty for no limit. */
	capacity: string;
	maxPerOrder: string;
	/** On Berlin's clocks, like the end. */
	saleStart: string;
	saleEnd: string;
	hidden: boolean;
	position: string;
	tiers: TierInput[];
}

export type ProductProblem =
	| "missing"
	| "skipped"
	| "end_before_start"
	| "after_edition"
	| "price_unreadable"
	| "price_too_high"
	| "not_dearer"
	| "free_but_listed";

/** By the path the API would name. */
export type ProductProblems = ReadonlyMap<string, ProductProblem>;

export const pricePath = (index: number) => `prices[${index}].priceCents`;
export const quantityPath = (index: number) => `prices[${index}].quantity`;

export function requirementOf({ kind, requirement }: ProductInput) {
	return kind === "ticket" ? requirement : "none";
}

export function vatRateOf({ kind, vatRateBp }: ProductInput) {
	return vatRateBp ?? USUAL_VAT_RATE[kind];
}

export function nextTierId(tiers: readonly TierInput[]) {
	return Math.max(0, ...tiers.map(({ id }) => id)) + 1;
}

/** An empty form, for a product after the `others`, or one with what `product` has. */
export function typedProduct(
	product: SellableProduct | null,
	others: readonly Product[],
): ProductInput {
	const texts = textsOf(product);
	if (!product) {
		const last = Math.max(0, ...others.map(({ position }) => position));
		return {
			kind: "ticket",
			requirement: "",
			texts,
			vatRateBp: null,
			capacity: "",
			maxPerOrder: "4",
			saleStart: "",
			saleEnd: "",
			hidden: false,
			position: String(Math.min(last + 1, MAX_POSITION)),
			tiers: [{ id: 1, price: "", quantity: "" }],
		};
	}
	return {
		kind: product.kind,
		requirement: product.shiftRequirement,
		texts,
		vatRateBp: product.vatRateBp,
		capacity: String(product.capacity ?? ""),
		maxPerOrder: String(product.maxPerOrder),
		saleStart: toDateTimeField(product.saleStartsAt),
		saleEnd: toDateTimeField(product.saleEndsAt),
		hidden: product.hidden,
		position: String(product.position),
		tiers: product.prices.map(({ priceCents, quantity }, index) => ({
			id: index + 1,
			price: toEuroField(priceCents),
			quantity: String(quantity ?? ""),
		})),
	};
}

function countOrNull(typed: string) {
	return typed === "" ? null : Number(typed);
}

function noTime(typed: string): ProductProblem {
	return typed === "" ? "missing" : "skipped";
}

function priceProblem(
	cents: number | null,
	before: number | null | undefined,
	hidden: boolean,
): ProductProblem | null {
	if (cents === null) return "price_unreadable";
	if (cents > MAX_PRICE_CENTS) return "price_too_high";
	if (cents === 0 && !hidden) return "free_but_listed";
	return before != null && cents <= before ? "not_dearer" : null;
}

/**
 * What to send, or what's wrong with what was typed. The API refuses these too, but doesn't say which
 * field it was. What an input checks by itself (required, min, max) isn't looked at again. `before` is
 * the product that's being edited.
 */
export function readProduct(
	input: ProductInput,
	edition: Pick<Edition, "endsAt">,
	before: Product | null,
): { body: ProductBody | null; problems: ProductProblems } {
	const problems = new Map<string, ProductProblem>();

	const shiftRequirement = requirementOf(input);
	if (shiftRequirement === "") problems.set("shiftRequirement", "missing");

	const saleStartsAt = readDateTimeField(input.saleStart, before?.saleStartsAt);
	const saleEndsAt = readDateTimeField(input.saleEnd, before?.saleEndsAt);
	if (!saleStartsAt) problems.set("saleStartsAt", noTime(input.saleStart));
	if (!saleEndsAt) problems.set("saleEndsAt", noTime(input.saleEnd));
	else if (Date.parse(saleEndsAt) > Date.parse(edition.endsAt)) {
		problems.set("saleEndsAt", "after_edition");
	} else if (
		saleStartsAt &&
		Date.parse(saleEndsAt) <= Date.parse(saleStartsAt)
	) {
		problems.set("saleEndsAt", "end_before_start");
	}

	const cents = input.tiers.map(({ price }) => readEuros(price));
	const prices = input.tiers.flatMap(({ quantity }, index) => {
		const priceCents = cents[index] ?? null;
		const problem = priceProblem(priceCents, cents[index - 1], input.hidden);
		if (problem) problems.set(pricePath(index), problem);
		return priceCents === null
			? []
			: [{ priceCents, quantity: countOrNull(quantity) }];
	});

	if (
		problems.size > 0 ||
		shiftRequirement === "" ||
		!saleStartsAt ||
		!saleEndsAt
	) {
		return { body: null, problems };
	}
	return {
		body: {
			kind: input.kind,
			...readTexts(input.texts),
			vatRateBp: vatRateOf(input),
			capacity: countOrNull(input.capacity),
			saleStartsAt,
			saleEndsAt,
			hidden: input.hidden,
			maxPerOrder: Number(input.maxPerOrder),
			shiftRequirement,
			position: Number(input.position),
			prices,
		},
		problems,
	};
}
