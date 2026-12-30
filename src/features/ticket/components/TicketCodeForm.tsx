import { useRef } from "react";
import { Button } from "#/components/ui/button";
import { AuthCard } from "#/features/account/components/AuthCard";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { refusedField } from "#/features/admin/lib/refusal";
import { errorMessage } from "#/lib/api/error-message";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { TicketAccess } from "../types";
import { TicketContact } from "./TicketContact";

interface TicketCodeFormProps {
	/** What found nothing any more, to correct it. */
	initial?: TicketAccess;
	isPending: boolean;
	error: Error | null;
	onSubmit: (access: TicketAccess) => void;
}

/**
 * Its inputs have no `name`: a form sent before the page's script runs would put them into the address
 * otherwise. For the same reason they're read from the page, not kept in state: what was typed by then stays.
 */
export function TicketCodeForm({
	initial,
	isPending,
	error,
	onSubmit,
}: TicketCodeFormProps) {
	const codeRef = useRef<HTMLInputElement>(null);
	const emailRef = useRef<HTMLInputElement>(null);

	return (
		<AuthCard
			title={m.ticket_code_title()}
			intro={m.ticket_code_intro()}
			footer={<TicketContact />}
		>
			<form
				className="flex flex-col gap-5"
				aria-busy={isPending}
				onSubmit={(event) => {
					event.preventDefault();
					onSubmit({
						code: codeRef.current?.value.trim() ?? "",
						email: emailRef.current?.value.trim() ?? "",
					});
				}}
			>
				<Field
					ref={codeRef}
					label={m.ticket_code()}
					hint={m.ticket_code_hint()}
					error={refusedField(error, "code")}
					defaultValue={initial?.code}
					autoComplete="off"
					autoCapitalize="characters"
					spellCheck={false}
					maxLength={64}
					pattern=".*\S.*"
					required
				/>
				<Field
					ref={emailRef}
					label={m.field_email()}
					hint={m.ticket_code_email_hint()}
					error={refusedField(error, "email")}
					defaultValue={initial?.email}
					type="email"
					autoComplete="email"
					maxLength={254}
					required
				/>
				{error && (
					<Notice>
						{isApiError(error, "NOT_FOUND")
							? m.ticket_code_not_found()
							: errorMessage(error)}
					</Notice>
				)}
				<Button type="submit" size="lg" disabled={isPending}>
					{isPending ? m.ticket_code_submitting() : m.ticket_code_submit()}
				</Button>
			</form>
		</AuthCard>
	);
}
