import {
	mutationOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { shopKeys } from "#/features/shop/api/shop";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { editionKeys } from "./editions";
import { paymentTimeout, readTimeout, SENT_ONCE, writeTimeout } from "./keys";
import { askFirst, NotSentError, showSaved } from "./lists";
import { orderKeys } from "./orders";
import { userKeys } from "./users";

export type Invitation = Schemas["InvitationDto"];
export type InvitationBody = Schemas["InvitationCreateDto"];

async function listInvitations(editionId: string) {
	return unwrap(
		await api.GET("/edition/{id}/invitation", {
			params: { path: { id: editionId } },
			signal: readTimeout(),
		}),
	);
}

/** Whatever became of them, the newest first. */
export const invitationListQueryOptions = (editionId: string) =>
	queryOptions({
		queryKey: editionKeys.invitations(editionId),
		queryFn: () => listInvitations(editionId),
	});

// After a failure as well, and not awaited: see editions.ts. An invitation moves its shift's places and
// may bring an account, and revoking one cancels its order.
function reload(client: QueryClient, editionId: string) {
	for (const queryKey of [
		editionKeys.list,
		editionKeys.invitations(editionId),
		editionKeys.products(editionId),
		editionKeys.sales(editionId),
		editionKeys.shifts(editionId),
		editionKeys.orders(editionId),
		orderKeys.all,
		userKeys.all,
		shopKeys.all,
	]) {
		void client.invalidateQueries({ queryKey });
	}
}

function isSameInvitation(body: InvitationBody, invitation: Invitation) {
	const { invitee, product, shift } = invitation;
	return (
		invitee.email?.toLowerCase() === body.email.toLowerCase() &&
		invitee.firstName === body.firstName &&
		invitee.lastName === body.lastName &&
		product.id === body.productId &&
		(shift?.id ?? null) === body.shiftId
	);
}

/**
 * Invites someone and mails them the link. The API takes the same invitation twice, and each holds a
 * place: so not if there's an open one like it, or one that wasn't `seen` yet when the form opened,
 * which a lost answer may have left and which may be used by now (D76).
 */
export const inviteMutationOptions = (editionId: string) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...editionKeys.invitations(editionId), "invite"],
		// It holds an address, and signing out only clears the queries
		gcTime: 0,
		mutationFn: async (
			{ body, seen }: { body: InvitationBody; seen: readonly string[] },
			{ client },
		) => {
			const invitations = await askFirst(
				client,
				editionKeys.invitations(editionId),
				() => listInvitations(editionId),
			);
			const isInvited = invitations.some(
				(invitation) =>
					isSameInvitation(body, invitation) &&
					(invitation.state === "open" || !seen.includes(invitation.id)),
			);
			if (isInvited) throw new NotSentError("exists");
			return unwrap(
				await api.POST("/invitation", { body, signal: writeTimeout() }),
			);
		},
		onSuccess: (saved, _variables, _result, { client }) => {
			client.setQueryData<Invitation[]>(
				editionKeys.invitations(editionId),
				(shown) => shown && [saved, ...shown],
			);
		},
		onSettled: (_data, _error, _variables, _result, { client }) =>
			reload(client, editionId),
	});

/**
 * Mails a new link, and the one before stops working. Without asking for the list first, and a lost answer
 * is no harm: sent twice, only the latest link works.
 */
export const resendInvitationMutationOptions = (editionId: string) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...editionKeys.invitations(editionId), "resend"],
		// See above
		gcTime: 0,
		mutationFn: async ({
			id,
			expiresAt,
		}: {
			id: string;
			expiresAt: string | undefined;
		}) =>
			unwrap(
				await api.POST("/invitation/{id}/mail", {
					params: { path: { id } },
					body: { expiresAt },
					signal: writeTimeout(),
				}),
			),
		onSuccess: (saved, _variables, _result, { client }) =>
			showSaved(client, editionKeys.invitations(editionId), saved),
		onSettled: (_data, _error, _variables, _result, { client }) =>
			reload(client, editionId),
	});

/** Ends an invitation and its unpaid order, whose payment the API ends at Mollie (D87). Twice is fine. */
export const revokeInvitationMutationOptions = (editionId: string) =>
	mutationOptions({
		...SENT_ONCE,
		mutationKey: [...editionKeys.invitations(editionId), "revoke"],
		// See above
		gcTime: 0,
		mutationFn: async ({ id }: { id: string }) =>
			unwrap(
				await api.POST("/invitation/{id}/revocation", {
					params: { path: { id } },
					signal: paymentTimeout(),
				}),
			),
		onSuccess: (saved, _variables, _result, { client }) =>
			showSaved(client, editionKeys.invitations(editionId), saved),
		onSettled: (_data, _error, _variables, _result, { client }) =>
			reload(client, editionId),
	});
