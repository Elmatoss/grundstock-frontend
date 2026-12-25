import { site } from "#/lib/site";
import { m } from "#/paraglide/messages";

export function OrderContact() {
	return (
		<p className="m-0">
			{m.order_contact()}{" "}
			<a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
		</p>
	);
}
