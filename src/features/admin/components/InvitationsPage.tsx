import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { editionListQueryOptions } from "../api/editions";
import { chooseEdition } from "../lib/editions";
import { EditionInvitations } from "./EditionInvitations";
import { NoEdition } from "./NoEdition";

const route = getRouteApi("/_protected/_admin/admin/einladungen");

export function InvitationsPage() {
	const { year, invitation } = route.useSearch();
	const navigate = route.useNavigate();
	const { data: editions } = useSuspenseQuery(editionListQueryOptions);
	const edition = chooseEdition(editions, year);

	if (!edition) return <NoEdition title={m.admin_tab_invitations()} />;
	return (
		<EditionInvitations
			key={edition.id}
			edition={edition}
			editions={editions}
			marked={invitation}
			onPickYear={(picked) => navigate({ search: { year: picked } })}
		/>
	);
}
