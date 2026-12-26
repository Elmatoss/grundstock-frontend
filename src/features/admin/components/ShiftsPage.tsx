import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { editionListQueryOptions } from "../api/editions";
import { chooseEdition } from "../lib/editions";
import { EditionShifts } from "./EditionShifts";
import { NoEdition } from "./NoEdition";

const route = getRouteApi("/_protected/_admin/admin/schichten/");

export function ShiftsPage() {
	const { year } = route.useSearch();
	const navigate = route.useNavigate();
	const { data: editions } = useSuspenseQuery(editionListQueryOptions);
	const edition = chooseEdition(editions, year);

	if (!edition) return <NoEdition title={m.admin_tab_shifts()} />;
	return (
		<EditionShifts
			key={edition.id}
			edition={edition}
			editions={editions}
			onPickYear={(picked) => navigate({ search: { year: picked } })}
		/>
	);
}
