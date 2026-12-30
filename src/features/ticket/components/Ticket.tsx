import { m } from "#/paraglide/messages";
import { changeHolderByLinkMutationOptions } from "../api/changeHolder";
import { useHolderChange } from "../hooks/useHolderChange";
import { ChangeHolderDialog } from "./ChangeHolderDialog";
import { TicketOfLink } from "./TicketOfLink";

interface TicketProps {
	token: string;
}

export function Ticket({ token }: TicketProps) {
	const { change, changing, outcome, open, close, send } = useHolderChange(
		changeHolderByLinkMutationOptions(token),
	);

	return (
		<>
			<TicketOfLink token={token} outcome={outcome} onChange={open} />
			{changing && (
				<ChangeHolderDialog
					holder={changing.holder}
					warning={m.ticket_change_warning()}
					change={change}
					onSend={send}
					onClose={close}
				/>
			)}
		</>
	);
}
