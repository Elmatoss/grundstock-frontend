import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { editionListQueryOptions } from "../api/editions";
import { chooseEdition } from "../lib/editions";
import { EditionProducts } from "./EditionProducts";
import { NoEdition } from "./NoEdition";

const route = getRouteApi("/_protected/_admin/admin/produkte");

export function ProductsPage() {
	const { year } = route.useSearch();
	const navigate = route.useNavigate();
	const { data: editions } = useSuspenseQuery(editionListQueryOptions);
	const edition = chooseEdition(editions, year);

	if (!edition) return <NoEdition title={m.admin_tab_products()} />;
	return (
		<EditionProducts
			key={edition.id}
			edition={edition}
			editions={editions}
			onPickYear={(picked) => navigate({ search: { year: picked } })}
		/>
	);
}
