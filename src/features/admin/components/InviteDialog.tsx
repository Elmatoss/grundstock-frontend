import { useId, useState } from "react";
import { Textarea } from "#/components/ui/textarea";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { localized } from "#/features/shop/lib/format";
import { isApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import {
	type Invitation,
	type InvitationBody,
	inviteMutationOptions,
} from "../api/invitations";
import type { Product } from "../api/products";
import type { Shift, ShiftType } from "../api/shifts";
import type { Team } from "../api/teams";
import { useSendOnce } from "../hooks/useSendOnce";
import { latestExpiry, readExpiry } from "../lib/invitationExpiry";
import { inviteRefusal } from "../lib/invitationRefusal";
import { formatMoment } from "../lib/moment";
import { refusedField } from "../lib/refusal";
import { ExpiryField } from "./ExpiryField";
import { FormDialog } from "./FormDialog";
import { InvitationShiftField } from "./InvitationShiftField";
import { SelectField } from "./SelectField";

interface InviteDialogProps {
	edition: Edition;
	/** The hidden ones, which are the only ones sold by invitation. */
	products: readonly Product[];
	teams: readonly Team[];
	types: readonly ShiftType[];
	shifts: readonly Shift[];
	/** The ids of the invitations that were listed when the dialog opened. */
	seen: readonly string[];
	onInvited: (invitation: Invitation) => void;
	onClose: () => void;
}

const LOCALES = {
	de: () => m.locale_de(),
	en: () => m.locale_en(),
} satisfies Record<InvitationBody["locale"], () => string>;
const LOCALE_KEYS = ["de", "en"] as const;

const EMPTY = {
	productId: "",
	shiftId: "",
	firstName: "",
	lastName: "",
	email: "",
	locale: "de" as InvitationBody["locale"],
	expiry: "",
	note: "",
};

export function InviteDialog({
	edition,
	products,
	teams,
	types,
	shifts,
	seen,
	onInvited,
	onClose,
}: InviteDialogProps) {
	const noteId = useId();
	const invite = useSendOnce(inviteMutationOptions(edition.id));
	const [input, setInput] = useState(() => ({
		...EMPTY,
		productId: products.length === 1 ? (products[0]?.id ?? "") : "",
	}));
	const [isChecked, setIsChecked] = useState(false);
	const change = (typed: Partial<typeof EMPTY>) =>
		setInput((current) => ({ ...current, ...typed }));
	/** The product, its shift and the expiry hang together: another one, and the refusal no longer holds. */
	const pick = (typed: Partial<typeof EMPTY>) => {
		const isRefused = ["productId", "shiftId", "expiresAt"].some((path) =>
			refusedField(invite.error, path),
		);
		if (isRefused || isApiError(invite.error, "SOLD_OUT")) invite.reset();
		change(typed);
	};

	// Both as they are by now: gone or of another kind, they have to be picked again
	const product = products.find(({ id }) => id === input.productId);
	const requirement = product?.shiftRequirement ?? "none";
	const shift = shifts.find(
		({ id, shiftTypeId }) =>
			id === input.shiftId &&
			types.find((type) => type.id === shiftTypeId)?.requirement ===
				requirement,
	);
	const latest = latestExpiry(edition, shift);
	const expiry = readExpiry(input.expiry, latest);
	const problem = isChecked && "problem" in expiry ? expiry.problem : undefined;
	const { error } = invite;

	const onSubmit = () => {
		setIsChecked(true);
		invite.reset();
		if ("problem" in expiry || !product) return;
		if (requirement !== "none" && !shift) return;
		invite.send(
			{
				seen,
				body: {
					email: input.email.trim(),
					firstName: input.firstName.trim(),
					lastName: input.lastName.trim(),
					locale: input.locale,
					productId: product.id,
					shiftId: shift?.id ?? null,
					expiresAt: expiry.expiresAt,
					note: input.note.trim() || null,
				},
			},
			{ onSuccess: onInvited },
		);
	};

	return (
		<FormDialog
			title={m.admin_invite_title()}
			intro={m.admin_invite_intro()}
			submitLabel={m.admin_invite_submit()}
			isPending={invite.isPending}
			error={error}
			errorText={error && inviteRefusal(error)}
			onSubmit={onSubmit}
			onClose={onClose}
		>
			<SelectField
				label={m.admin_product()}
				hint={m.admin_invite_product_hint()}
				required
				value={product?.id ?? ""}
				error={refusedField(error, "productId")}
				onChange={({ target }) => pick({ productId: target.value })}
			>
				{!product && <option value="">{m.admin_invite_choose()}</option>}
				{products.map(({ id, name }) => (
					<option key={id} value={id}>
						{localized(name)}
					</option>
				))}
			</SelectField>
			{requirement !== "none" && (
				<InvitationShiftField
					requirement={requirement}
					teams={teams}
					types={types}
					shifts={shifts}
					value={shift?.id ?? ""}
					error={
						isApiError(error, "SOLD_OUT")
							? m.admin_invite_sold_out()
							: refusedField(error, "shiftId")
					}
					onChange={(shiftId) => pick({ shiftId })}
				/>
			)}
			<Field
				label={m.field_first_name()}
				hint={m.admin_invite_name_hint()}
				maxLength={100}
				// The browser would offer other people's names to whoever sits here next
				autoComplete="off"
				required
				value={input.firstName}
				error={refusedField(error, "firstName")}
				onChange={({ target }) => change({ firstName: target.value })}
			/>
			<Field
				label={m.field_last_name()}
				maxLength={100}
				autoComplete="off"
				required
				value={input.lastName}
				error={refusedField(error, "lastName")}
				onChange={({ target }) => change({ lastName: target.value })}
			/>
			<Field
				label={m.field_email()}
				hint={m.admin_invite_email_hint()}
				type="email"
				maxLength={254}
				autoComplete="off"
				required
				value={input.email}
				error={refusedField(error, "email")}
				onChange={({ target }) => change({ email: target.value })}
			/>
			<SelectField
				label={m.account_data_locale()}
				hint={m.admin_invite_locale_hint()}
				value={input.locale}
				error={refusedField(error, "locale")}
				onChange={({ target }) => {
					const locale = LOCALE_KEYS.find((key) => key === target.value);
					if (locale) change({ locale });
				}}
			>
				{LOCALE_KEYS.map((key) => (
					<option key={key} value={key}>
						{LOCALES[key]()}
					</option>
				))}
			</SelectField>
			<ExpiryField
				hint={m.admin_invite_expiry_hint({ date: formatMoment(latest) })}
				latest={latest}
				required
				value={input.expiry}
				problem={problem}
				error={error}
				onChange={(typed) => pick({ expiry: typed })}
			/>
			<div className="flex flex-col gap-1.5">
				<label htmlFor={noteId} className="text-sm font-semibold text-moon">
					{m.admin_invitation_note()}
				</label>
				<Textarea
					id={noteId}
					maxLength={1000}
					value={input.note}
					aria-describedby={`${noteId}-hint`}
					onChange={({ target }) => change({ note: target.value })}
				/>
				<p id={`${noteId}-hint`} className="m-0 text-xs text-moon-dim">
					{m.admin_invite_note_hint()}
				</p>
			</div>
			{problem && !error && <Notice>{m.admin_form_marked()}</Notice>}
		</FormDialog>
	);
}
