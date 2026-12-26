import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { editionListQueryOptions } from "../api/editions";
import { chooseEdition } from "../lib/editions";
import { NewShifts } from "./NewShifts";
import { NoEdition } from "./NoEdition";

const route = getRouteApi("/_protected/_admin/admin/schichten/neu");

export function NewShiftsPage() {
	const { year, type } = route.useSearch();
	const navigate = route.useNavigate();
	const { data: editions } = useSuspenseQuery(editionListQueryOptions);
	const edition = chooseEdition(editions, year);

	if (!edition) return <NoEdition title={m.admin_new_shifts_title()} />;
	return (
		<NewShifts
			key={edition.id}
			edition={edition}
			typeId={type ?? ""}
			onPickType={(picked) =>
				navigate({
					search: { year: edition.year, type: picked || undefined },
					replace: true,
					resetScroll: false,
				})
			}
		/>
	);
}
