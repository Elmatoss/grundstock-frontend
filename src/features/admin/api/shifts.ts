import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { type SendableRow, timesKey } from "../lib/shiftRows";
import { editionKeys } from "./editions";
import { readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, NotSentError, showSaved, withUntouched } from "./lists";
import { teamKeys } from "./teams";

export type ShiftType = Schemas["ShiftTypeDto"];
export type Shift = Schemas["ShiftDto"];
type ShiftTypeBody = Schemas["ShiftTypeUpdateDto"];

type ShiftBody = Schemas["ShiftUpdateDto"];

async function listShiftTypes(editionId: string) {
	return unwrap(
		await api.GET("/edition/{id}/shift-type", {
			params: { path: { id: editionId } },
			signal: readTimeout(),
		}),
	);
}

async function listShifts(editionId: string) {
	return unwrap(
		await api.GET("/edition/{id}/shift", {
			params: { path: { id: editionId } },
			signal: readTimeout(),
		}),
	);
}

/** In the order they were created. */
export const shiftTypeListQueryOptions = (editionId: string) =>
	queryOptions({
		queryKey: editionKeys.shiftTypes(editionId),
		queryFn: () => listShiftTypes(editionId),
	});

/** With their places taken, by start. */
export const shiftListQueryOptions = (editionId: string) =>
	queryOptions({
		queryKey: editionKeys.shifts(editionId),
		queryFn: () => listShifts(editionId),
	});

// After a failure as well: the change may have been made, or the list was out of date. Not awaited, so
// that a slow list doesn't hold up the form. The Gewerke too: one may have been archived or added.
function reload(client: QueryClient, editionId: string) {
	void client.invalidateQueries({ queryKey: teamKeys.all });
	void client.invalidateQueries({ queryKey: editionKeys.shifts(editionId) });
	void client.invalidateQueries({
		queryKey: editionKeys.shiftTypes(editionId),
	});
	// Their list says whether the shifts cover the tickets
	void client.invalidateQueries({ queryKey: editionKeys.products(editionId) });
	void client.invalidateQueries({ queryKey: shopKeys.all });
}

export function isSameType(
	{ teamId, name, requirement }: ShiftTypeBody,
	type: ShiftType,
) {
	return (
		type.teamId === teamId &&
		type.requirement === requirement &&
		type.name.de === name.de
	);
}

function typeBodyOf(type: ShiftType): ShiftTypeBody {
	const { teamId, name, description, requirement } = type;
	return { teamId, name, description, requirement };
}

/**
 * Creates a shift type, or changes `type`, which is as the form opened with it. The API takes the same
 * new one twice, so an answer that was lost, or another admin, mustn't make this add it again.
 */
export const saveShiftTypeMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "shift-types", "save"],
	mutationFn: async (
		{
			type,
			editionId,
			body,
		}: { type: ShiftType | null; editionId: string; body: ShiftTypeBody },
		{ client },
	) => {
		const types = await askFirst(
			client,
			editionKeys.shiftTypes(editionId),
			() => listShiftTypes(editionId),
		);
		if (type) {
			const current = types.find(({ id }) => id === type.id) ?? type;
			return unwrap(
				await api.PUT("/shift-type/{id}", {
					params: { path: { id: type.id } },
					body: withUntouched(body, type, current, typeBodyOf),
					signal: writeTimeout(),
				}),
			);
		}
		if (types.some((existing) => isSameType(body, existing))) {
			throw new NotSentError("exists");
		}
		return unwrap(
			await api.POST("/shift-type", {
				body: { ...body, editionId },
				signal: writeTimeout(),
			}),
		);
	},
	onSuccess: (saved, { editionId }, _result, { client }) =>
		showSaved(client, editionKeys.shiftTypes(editionId), saved),
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});

export const deleteShiftTypeMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "shift-types", "delete"],
	mutationFn: async ({ id }: { id: string; editionId: string }) => {
		const result = await api.DELETE("/shift-type/{id}", {
			params: { path: { id } },
			signal: writeTimeout(),
		});
		// Gone already, which is what was asked for
		if (result.response.status !== 404) unwrap(result);
	},
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});

export interface NewShifts {
	editionId: string;
	shiftTypeId: string;
	capacity: number;
	rows: readonly SendableRow[];
}

/** All of the rows, or none. Asks for the list first, as for a new shift type. */
export const createShiftsMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "shifts", "create"],
	mutationFn: async (
		{ editionId, shiftTypeId, capacity, rows }: NewShifts,
		{ client },
	) => {
		const shifts = await askFirst(client, editionKeys.shifts(editionId), () =>
			listShifts(editionId),
		);
		const known = new Set(
			shifts.filter((shift) => shift.shiftTypeId === shiftTypeId).map(timesKey),
		);
		if (rows.some((row) => known.has(timesKey(row)))) {
			throw new NotSentError("exists");
		}
		return unwrap(
			await api.POST("/shift", {
				body: {
					shiftTypeId,
					capacity,
					times: rows.map(({ startsAt, endsAt }) => ({ startsAt, endsAt })),
				},
				signal: writeTimeout(),
			}),
		);
	},
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});

// The times go together: one admin's start with another's end would be a shift that nobody entered
function shiftPartsOf({ startsAt, endsAt, capacity }: ShiftBody) {
	return { times: [startsAt, endsAt] as const, capacity };
}

/** Changes `shift`, which is as the form opened with it. */
export const updateShiftMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "shifts", "update"],
	mutationFn: async (
		{
			shift,
			editionId,
			body,
		}: { shift: Shift; editionId: string; body: ShiftBody },
		{ client },
	) => {
		const shifts = await askFirst(client, editionKeys.shifts(editionId), () =>
			listShifts(editionId),
		);
		const current = shifts.find(({ id }) => id === shift.id) ?? shift;
		const {
			times: [startsAt, endsAt],
			capacity,
		} = withUntouched(shiftPartsOf(body), shift, current, shiftPartsOf);
		return unwrap(
			await api.PUT("/shift/{id}", {
				params: { path: { id: shift.id } },
				body: { startsAt, endsAt, capacity },
				signal: writeTimeout(),
			}),
		);
	},
	onSuccess: (saved, { editionId }, _result, { client }) =>
		showSaved(client, editionKeys.shifts(editionId), saved),
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});

export const deleteShiftMutationOptions = mutationOptions({
	...SENT_ONCE,
	mutationKey: [...editionKeys.all, "shifts", "delete"],
	mutationFn: async ({ id }: { id: string; editionId: string }) => {
		const result = await api.DELETE("/shift/{id}", {
			params: { path: { id } },
			signal: writeTimeout(),
		});
		// Gone already, which is what was asked for
		if (result.response.status !== 404) unwrap(result);
	},
	onSettled: (_data, _error, { editionId }, _result, { client }) => {
		reload(client, editionId);
	},
});
