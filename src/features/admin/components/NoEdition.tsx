import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { AdminHeading } from "./AdminHeading";

/** Shifts, products and orders belong to an edition, so without one there's nothing to show yet. */
export function NoEdition({ title }: { title: string }) {
	return (
		<main className="flex flex-col gap-8">
			<AdminHeading title={title} intro={m.admin_no_edition()}>
				<Link to="/admin/festivals" className="btn btn-primary no-underline">
					{m.admin_edition_new()}
				</Link>
			</AdminHeading>
		</main>
	);
}
