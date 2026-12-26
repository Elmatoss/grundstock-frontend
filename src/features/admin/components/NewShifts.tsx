import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Button } from "#/components/ui/button";
import { Field } from "#/features/account/components/Field";
import { Notice } from "#/features/account/components/Notice";
import { localized } from "#/features/shop/lib/format";
import { ApiError } from "#/lib/api/errors";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";
import {
	createShiftsMutationOptions,
	shiftListQueryOptions,
	shiftTypeListQueryOptions,
} from "../api/shifts";
import { teamListQueryOptions } from "../api/teams";
import { useSendOnce } from "../hooks/useSendOnce";
import { toBerlin } from "../lib/berlinTime";
import { refusalText, refusedField } from "../lib/refusal";
import { readDraft, removeDraft, writeDraft } from "../lib/shiftDraft";
import {
	addRows,
	checkRows,
	MAX_ROWS,
	nextRowId,
	refusedRows,
	type ShiftRow,
	timesKey,
} from "../lib/shiftRows";
import { AdminHeading } from "./AdminHeading";
import { SelectField } from "./SelectField";
import { ShiftPatternForm } from "./ShiftPatternForm";
import { ShiftRowFields } from "./ShiftRowFields";

interface NewShiftsProps {
	edition: Edition;
	/** Empty until one is picked. */
	typeId: string;
	onPickType: (typeId: string) => void;
}

/** Several shifts of one type at once: a pattern fills the list, and each row can be changed. */
export function NewShifts({ edition, typeId, onPickType }: NewShiftsProps) {
	const formId = useId();
	const { data: teams } = useSuspenseQuery(teamListQueryOptions);
	const { data: types } = useSuspenseQuery(
		shiftTypeListQueryOptions(edition.id),
	);
	const { data: shifts } = useSuspenseQuery(shiftListQueryOptions(edition.id));
	const create = useSendOnce({
		...createShiftsMutationOptions,
		// Here, as send()'s own callback isn't called once the page is left
		onSuccess: (_shifts, sent) => removeDraft(sent),
	});
	const placeOf = (shiftTypeId: string) => ({
		editionId: edition.id,
		shiftTypeId,
	});
	const [draft] = useState(() => readDraft(placeOf(typeId)));
	const [rows, setRows] = useState<ShiftRow[]>(draft?.rows ?? []);
	const [capacity, setCapacity] = useState(draft?.capacity ?? "");

	const type = types.find(({ id }) => id === typeId);
	const isTypeGone = typeId !== "" && !type;
	const { sendable, notes } = checkRows(
		rows,
		shifts.filter(({ shiftTypeId }) => shiftTypeId === typeId),
	);
	const toCorrect = [...notes.values()].filter(({ field }) => field).length;
	const needless = notes.size - toCorrect;
	const canSend =
		toCorrect === 0 && sendable.length > 0 && sendable.length <= MAX_ROWS;

	// What was refused, as long as the row still says the same
	const sent = create.error ? (create.variables?.rows ?? []) : [];
	const refused = refusedRows(
		create.error instanceof ApiError ? create.error.errors : [],
		sent,
	);
	const refusedAt = (row: ShiftRow) => {
		const now = sendable.find(({ id }) => id === row.id);
		const before = sent.find(({ id }) => id === row.id);
		return now && before && timesKey(now) === timesKey(before)
			? refused.get(row.id)
			: undefined;
	};

	const changeRows = (next: ShiftRow[]) => {
		setRows(next);
		writeDraft(placeOf(typeId), { capacity, rows: next });
	};

	// The rows go along, unless the other type has some of its own: then each keeps theirs. Rows without
	// a type join them, or they'd be out of sight.
	const pickType = (picked: string) => {
		const left = readDraft(placeOf(picked));
		if (left && type) {
			setRows(left.rows);
			setCapacity(left.capacity);
			create.reset();
			onPickType(picked);
			return;
		}
		if (left) {
			const joined = addRows(rows, left.rows);
			const places = capacity || left.capacity;
			setRows(joined);
			setCapacity(places);
			writeDraft(placeOf(picked), { capacity: places, rows: joined });
		} else {
			writeDraft(placeOf(picked), { capacity, rows });
		}
		removeDraft(placeOf(typeId));
		onPickType(picked);
	};

	const onSubmit = () => {
		if (!type || !canSend) return;
		create.send(
			{
				editionId: edition.id,
				shiftTypeId: type.id,
				capacity: Number(capacity),
				rows: sendable,
			},
			{ onSuccess: () => setRows([]) },
		);
	};

	return (
		<main className="flex flex-col gap-10">
			<AdminHeading
				title={m.admin_new_shifts_title()}
				intro={m.admin_new_shifts_intro({ year: edition.year, max: MAX_ROWS })}
			>
				<Link
					to="/admin/schichten"
					search={{ year: edition.year }}
					className="btn btn-secondary no-underline"
				>
					{m.admin_back_to_shifts()}
				</Link>
			</AdminHeading>

			<div className="grid gap-5 sm:grid-cols-2">
				<SelectField
					label={m.admin_type()}
					form={formId}
					required
					disabled={create.isPending}
					value={typeId}
					error={
						isTypeGone
							? m.admin_type_gone()
							: refusedField(create.error, "shiftTypeId")
					}
					onChange={({ target }) => pickType(target.value)}
				>
					<option value="">{m.admin_type_choose()}</option>
					{isTypeGone && <option value={typeId}>{m.admin_type_gone()}</option>}
					{teams.map((team) => {
						const teamTypes = types.filter(({ teamId }) => teamId === team.id);
						return (
							teamTypes.length > 0 && (
								<optgroup key={team.id} label={localized(team.name)}>
									{teamTypes.map(({ id, name }) => (
										<option key={id} value={id}>
											{localized(name)}
										</option>
									))}
								</optgroup>
							)
						);
					})}
				</SelectField>
				<Field
					label={m.admin_capacity()}
					hint={m.admin_capacity_each()}
					form={formId}
					type="number"
					min={1}
					max={1000}
					step={1}
					required
					disabled={create.isPending}
					value={capacity}
					error={refusedField(create.error, "capacity")}
					onChange={({ target }) => {
						setCapacity(target.value);
						writeDraft(placeOf(typeId), { capacity: target.value, rows });
					}}
				/>
			</div>

			<ShiftPatternForm
				firstDay={toBerlin(edition.startsAt).date}
				lastDay={toBerlin(edition.endsAt).date}
				room={Math.max(0, MAX_ROWS - rows.length)}
				disabled={create.isPending}
				onAdd={(added) => changeRows(addRows(rows, added))}
			/>

			<form
				id={formId}
				aria-busy={create.isPending}
				className="flex flex-col gap-5"
				onSubmit={(event) => {
					event.preventDefault();
					onSubmit();
				}}
			>
				<div className="flex flex-wrap items-baseline justify-between gap-3">
					<h2 className="m-0 font-display text-2xl font-normal text-moon">
						{m.admin_rows_title()}
					</h2>
					<p className="m-0 text-sm text-moon-dim">
						{m.admin_rows_count({ count: rows.length, max: MAX_ROWS })}
					</p>
				</div>
				{rows.length === 0 ? (
					<p className="m-0 text-moon-dim">{m.admin_rows_empty()}</p>
				) : (
					<ol className="m-0 flex list-none flex-col gap-3 p-0">
						{rows.map((row, index) => (
							<ShiftRowFields
								key={row.id}
								row={row}
								number={index + 1}
								note={notes.get(row.id)}
								refused={refusedAt(row)}
								disabled={create.isPending}
								onChange={(changed) =>
									changeRows(
										rows.map((other) =>
											other.id === changed.id ? changed : other,
										),
									)
								}
								onRemove={() =>
									changeRows(rows.filter(({ id }) => id !== row.id))
								}
							/>
						))}
					</ol>
				)}
				<div className="flex flex-wrap gap-3">
					<Button
						type="button"
						variant="secondary"
						disabled={create.isPending || rows.length >= MAX_ROWS}
						onClick={() =>
							changeRows([
								...rows,
								{
									id: nextRowId(rows),
									date: rows.at(-1)?.date ?? toBerlin(edition.startsAt).date,
									from: "",
									to: "",
								},
							])
						}
					>
						{m.admin_row_add()}
					</Button>
					{needless > 0 && (
						<Button
							type="button"
							variant="secondary"
							disabled={create.isPending}
							onClick={() =>
								changeRows(
									rows.filter(({ id }) => {
										const note = notes.get(id);
										return !note || note.field;
									}),
								)
							}
						>
							{m.admin_rows_remove_needless({ count: needless })}
						</Button>
					)}
				</div>

				{create.error && <Notice>{refusalText(create.error)}</Notice>}
				{create.isSuccess && (
					<Notice tone="success">
						{m.admin_shifts_created({ count: create.data.length })}
					</Notice>
				)}
				{toCorrect > 0 && (
					<p className="m-0 text-sm text-moon-dim">
						{m.admin_rows_to_correct({ count: toCorrect })}
					</p>
				)}
				<div>
					<Button type="submit" disabled={create.isPending || !canSend}>
						{m.admin_shifts_create({ count: sendable.length })}
					</Button>
				</div>
			</form>
		</main>
	);
}
