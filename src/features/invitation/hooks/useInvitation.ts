import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { leaveFor } from "#/features/order/lib/leaveFor";
import { orderHref } from "#/features/order/lib/orderHref";
import type { OrderAccess } from "#/features/order/types";
import { isOutcomeUnknown } from "#/features/shop/api/shop";
import { useLeaveGuard } from "#/features/shop/hooks/useLeaveGuard";
import type { CreatedOrder } from "#/features/shop/types";
import { isDeadLink } from "#/features/ticket/api/ticket";
import { isApiError } from "#/lib/api/errors";
import {
	invitationKeys,
	openInvitationQueryOptions,
	orderByInvitationMutationOptions,
} from "../api/invitation";

export function useInvitation(token: string) {
	const queryClient = useQueryClient();
	const query = useQuery(openInvitationQueryOptions(token));
	const order = useMutation(orderByInvitationMutationOptions);
	/** Why the last click didn't order. */
	const [refusal, setRefusal] = useState<unknown>(null);
	/** An order was waiting for a transfer at that click or one before, which may have ended it. */
	const [hadTransfer, setHadTransfer] = useState(false);
	/** What the API refused as an old price. */
	const [oldCents, setOldCents] = useState<number | null>(null);
	const [placed, setPlaced] = useState<OrderAccess | null>(null);

	const isOrdering = () =>
		queryClient.isMutating({ mutationKey: invitationKeys.order }) > 0;
	useLeaveGuard(isOrdering);

	const priceCents = query.data?.product.priceCents ?? null;
	const priceChange =
		oldCents !== null && priceCents !== null && oldCents !== priceCents
			? { from: oldCents, to: priceCents }
			: null;
	const canOrder =
		priceCents !== null &&
		!order.isPending &&
		!query.isFetching &&
		!query.isError;

	const reload = () => void query.refetch();

	const goToOrder = (access: OrderAccess) => leaveFor(orderHref(access));

	// Runs even if this page is gone by then: only this answer holds the token
	const arrive = ({ reference, accessToken }: CreatedOrder) => {
		const access = { reference, token: accessToken };
		setPlaced(access);
		goToOrder(access);
	};

	const refuse = (error: unknown, sentCents: number) => {
		setRefusal(error);
		if (isApiError(error, "PRICE_CHANGED")) setOldCents(sentCents);
		if (
			isApiError(error, "PRICE_CHANGED") ||
			isApiError(error, "SOLD_OUT") ||
			// It may have got through, and then ended the transfer that the page still names
			isOutcomeUnknown(error)
		) {
			reload();
		}
	};

	const submit = () => {
		// Two clicks in a row come before the button is disabled
		if (!canOrder || isOrdering()) return;
		setRefusal(null);
		setOldCents(null);
		if (query.data?.transferDueDate) setHadTransfer(true);
		order
			.mutateAsync({ token, expectedTotalCents: priceCents })
			.then(arrive, (error) => refuse(error, priceCents));
	};

	/** After an order the invitation stands differently: it may be used, or wait for a transfer. */
	const startOver = () => {
		setPlaced(null);
		setHadTransfer(false);
		reload();
	};

	return {
		invitation: query.data,
		loadedAt: query.dataUpdatedAt,
		loadError: query.error,
		isDead: isDeadLink(query.error) || isApiError(refusal, "INVALID_TOKEN"),
		isLoading: query.isFetching,
		reload,
		refusal,
		hadTransfer,
		priceChange,
		placed,
		goToOrder,
		startOver,
		isOrdering: order.isPending,
		canOrder,
		submit,
	};
}

export type InvitationState = ReturnType<typeof useInvitation>;
