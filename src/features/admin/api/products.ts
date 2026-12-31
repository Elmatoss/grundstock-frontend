import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { ApiError, isApiError, unwrap } from "#/lib/api/errors";
import { limitsTooLow, type ProductLimit } from "../lib/productLimits";
import { editionKeys } from "./editions";
import { readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, NotSentError, withUntouched } from "./lists";

export type EditionProducts = Schemas["EditionProductsDto"];
export type ShiftCoverage = Schemas["ShiftCoverageDto"];
export type ProductBody = Schemas["ProductUpdateDto"];
export type PriceTier = Schemas["PriceTierDto"];
export type Product = Schemas["ProductDto"];
/** Tokens and merch come later; the API has no way to write them yet. */
export type SellableProduct = Product & Pick<ProductBody, "kind">;

export function isSellable(product: Product): product is SellableProduct {
	return product.kind === "ticket" || product.kind === "shuttle";
}

/** CAPACITY_TOO_LOW, with the limits that are: the API doesn't say which. */
export class LimitTooLowError extends ApiError {
	readonly limits: readonly ProductLimit[];

	constructor({ status, code }: ApiError, limits: LimitTooLowError["limits"]) {
		super(status, code);
		this.limits = limits;
	}
}

async function listProducts(editionId: string) {
	return unwrap(
		await api.GET("/edition/{id}/product", {
			params: { path: { id: editionId } },
			signal: readTimeout(),
		}),
	);
}

/** In the shop's order, hidden ones too, and whether the shifts cover their tickets. */
export const productListQueryOptions = (editionId: string) =>
	queryOptions({
		queryKey: editionKeys.products(editionId),
		queryFn: () => listProducts(editionId),
	});

// After a failure as well: the change may have been made, or the list was out of date. Not awaited, so
// that a slow list doesn't hold up the form. The editions too: a sale ends by its edition's end, which
// may have moved.
function reload(client: QueryClient, editionId: string) {
	void client.invalidateQueries({ queryKey: editionKeys.list });
	void client.invalidateQueries({ queryKey: editionKeys.products(editionId) });
	void client.invalidateQueries({ queryKey: editionKeys.sales(editionId) });
	void client.invalidateQueries({ queryKey: shopKeys.all });
}

function isSameProduct({ kind, name }: ProductBody, product: Product) {
	return product.kind === kind && product.name.de === name.de;
}

// Kind and shift go together, and so do the sale's start and end: one admin's with another's is something
// nobody entered
function partsOf({ kind, shiftRequirement, prices, ...body }: ProductBody) {
	return {
		sort: [kind, shiftRequirement] as const,
		sale: [body.saleStartsAt, body.saleEndsAt] as const,
		name: body.name,
		description: body.description,
		vatRateBp: body.vatRateBp,
		capacity: body.capacity,
		hidden: body.hidden,
		maxPerOrder: body.maxPerOrder,
		position: body.position,
		// As a whole, like the API replaces them
		prices: prices.map(({ priceCents, quantity }) => ({
			priceCents,
			quantity,
		})),
	};
}

async function updateProduct(
	product: SellableProduct,
	current: SellableProduct,
	body: ProductBody,
) {
	const {
		sort: [kind, shiftRequirement],
		sale: [saleStartsAt, saleEndsAt],
		...rest
	} = withUntouched(partsOf(body), product, current, partsOf);
	const sent: ProductBody = {
		...rest,
		kind,
		shiftRequirement,
		saleStartsAt,
		saleEndsAt,
	};
	// One admin made it free, the other listed it. The API refuses that, so what this form shows goes
	if (!sent.hidden && sent.prices.some(({ priceCents }) => priceCents === 0)) {
		sent.hidden = body.hidden;
		sent.prices = body.prices;
	}
	try {
		return unwrap(
			await api.PUT("/product/{id}", {
				params: { path: { id: product.id } },
				body: sent,
				signal: writeTimeout(),
			}),
		);
	} catch (error) {
		if (!isApiError(error, "CAPACITY_TOO_LOW")) throw error;
		throw new LimitTooLowError(error, limitsTooLow(sent, current));
	}
}

/**
 * Creates a product with its tiers, or changes `product`, which is as the form opened with it. The API
 * takes the same new one twice, so an answer that was lost, or another admin, mustn't make this add it
 * again.
 */
export const saveProductMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "products", "save"],
	mutationFn: async (
		{
			product,
			editionId,
			body,
		}: {
			product: SellableProduct | null;
			editionId: string;
			body: ProductBody;
		},
		{ client },
	) => {
		const { products } = await askFirst(
			client,
			editionKeys.products(editionId),
			() => listProducts(editionId),
		);
		if (product) {
			const current = products
				.filter(isSellable)
				.find(({ id }) => id === product.id);
			return updateProduct(product, current ?? product, body);
		}
		if (products.some((existing) => isSameProduct(body, existing))) {
			throw new NotSentError("exists");
		}
		return unwrap(
			await api.POST("/product", {
				body: { ...body, editionId },
				signal: writeTimeout(),
			}),
		);
	},
	// At once: a form opened before the list is loaded again would start with the old values
	onSuccess: (saved, { editionId }, _result, { client }) => {
		client.setQueryData<EditionProducts>(
			editionKeys.products(editionId),
			(list) =>
				list && {
					...list,
					products: list.products.map((product) =>
						product.id === saved.id ? saved : product,
					),
				},
		);
	},
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});

export const deleteProductMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "products", "delete"],
	mutationFn: async ({ id }: { id: string; editionId: string }) => {
		const result = await api.DELETE("/product/{id}", {
			params: { path: { id } },
			signal: writeTimeout(),
		});
		// Gone already, which is what was asked for
		if (result.response.status !== 404) unwrap(result);
	},
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});
