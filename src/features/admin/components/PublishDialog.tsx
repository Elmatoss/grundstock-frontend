import { m } from "#/paraglide/messages";
import { type Edition, publishEditionMutationOptions } from "../api/editions";
import { useSendOnce } from "../hooks/useSendOnce";
import { FormDialog } from "./FormDialog";

interface PublishDialogProps {
	/** Published if it's hidden, hidden if it's published. */
	edition: Edition;
	onClose: () => void;
}

export function PublishDialog({ edition, onClose }: PublishDialogProps) {
	const publish = useSendOnce(publishEditionMutationOptions);
	const { id, year, publishedAt } = edition;
	const published = publishedAt === null;

	return (
		<FormDialog
			title={
				published
					? m.admin_publish_title({ year })
					: m.admin_hide_title({ year })
			}
			intro={published ? m.admin_publish_text() : m.admin_hide_text()}
			submitLabel={published ? m.admin_publish() : m.admin_hide()}
			danger={!published}
			isPending={publish.isPending}
			error={publish.error}
			onSubmit={() => publish.send({ id, published }, { onSuccess: onClose })}
			onClose={onClose}
		/>
	);
}
