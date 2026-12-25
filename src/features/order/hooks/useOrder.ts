import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNow } from "#/features/timetable/hooks/useNow";
import { isApiError } from "#/lib/api/errors";
import {
	cancelOrderMutationOptions,
	orderKeys,
	orderStatusQueryOptions,
	payOrderMutationOptions,
} from "../api/order";
import { isOutdated } from "../lib/clickOutcome";
import { holdOf, timeLeft } from "../lib/hold";
import { leaveFor } from "../lib/leaveFor";
import { orderView } from "../lib/orderView";
import { isUnknownOrder, pollDelay } from "../lib/polling";
import type { ClickOutcome, OrderAccess, OrderAnswer } from "../types";

// About 15 s for Mollie's webhook. Then the buttons come: a buyer who gave up there looks the same
const CONFIRMING_ANSWERS = 5;

interface AskedState {
	data: OrderAnswer | undefined;
	errorUpdateCount: number;
}

function countAnswers({ data, errorUpdateCount }: AskedState) {
	return (data?.count ?? 0) + errorUpdateCount;
}

export function useOrder(access: OrderAccess) {
	const queryClient = useQueryClient();
	const now = useNow(1000);
	const pay = useMutation(payOrderMutationOptions);
	const cancel = useMutation(cancelOrderMutationOptions);
	const [outcome, setOutcome] = useState<ClickOutcome | null>(null);
	// The answer the polling counts from; null starts it over with the next render
	const [polling, setPolling] = useState<{
		phase: string;
		since: number;
	} | null>(null);

	const describe = (state: AskedState) => {
		const answer = state.data;
		if (!answer) return null;
		const refusedAfter =
			outcome && isApiError(outcome.error, "CONFLICT") ? outcome.count : null;
		return orderView(answer.order, {
			hold: holdOf(answer, now, refusedAfter),
			isUnderWay: isApiError(outcome?.error, "PAYMENT_UNDER_WAY"),
			isConfirming:
				answer.isOpenSinceFirst && countAnswers(state) <= CONFIRMING_ANSWERS,
		});
	};
	// Off to Mollie, unless the buyer stops that: then the status says what's possible again
	const isLeaving = outcome?.checkoutUrl !== undefined;
	const isLive = (state: AskedState) =>
		state.data !== undefined && (isLeaving || describe(state)?.live === true);
	const delayAfter = (state: AskedState & { error: unknown }) =>
		pollDelay({
			live: isLive(state),
			answers: countAnswers(state) - (polling?.since ?? 0),
			error: state.error,
		});

	const query = useQuery({
		...orderStatusQueryOptions(access),
		refetchInterval: ({ state }) => delayAfter(state),
	});

	const view = describe(query);
	const live = isLive(query);
	// Quick again whenever there's something new to wait for
	const phase = isLeaving ? "leaving" : view?.live ? view.kind : "still";
	if (polling?.phase !== phase) {
		setPolling({ phase, since: countAnswers(query) });
	}
	if (outcome && query.data && isOutdated(outcome, query.data, now)) {
		setOutcome(null);
	}

	const checkAgain = () => {
		setPolling(null);
		void query.refetch();
	};

	// Two clicks in a row come before the buttons are disabled
	const isActing = () =>
		queryClient.isMutating({ mutationKey: orderKeys.all }) > 0;

	const settle = (result: Pick<ClickOutcome, "error" | "checkoutUrl">) => {
		const answer = queryClient.getQueryData(
			orderStatusQueryOptions(access).queryKey,
		);
		setOutcome({ at: Date.now(), count: answer?.count ?? 0, ...result });
	};

	// Asks for the status too: without an answer, the click may have gone through all the same
	const onError = (error: unknown) => {
		settle({ error });
		checkAgain();
	};

	const startPayment = () => {
		if (isActing()) return;
		setOutcome(null);
		pay.mutate(access, {
			onSuccess: ({ checkoutUrl }) => {
				settle({ error: null, checkoutUrl });
				leaveFor(checkoutUrl);
			},
			onError,
		});
	};

	const cancelOrder = () => {
		if (isActing()) return;
		setOutcome(null);
		cancel.mutate(access, {
			onSuccess: () => {
				settle({ error: null });
				checkAgain();
			},
			onError,
		});
	};

	// Back from Mollie with the browser's back button, the page can be as it was when it left. Its
	// buttons stay as they are until the answer is here
	useEffect(() => {
		const onPageShow = (event: PageTransitionEvent) => {
			if (event.persisted) checkAgain();
		};
		window.addEventListener("pageshow", onPageShow);
		return () => window.removeEventListener("pageshow", onPageShow);
	});

	return {
		order: query.data?.order,
		view,
		msLeft: query.data ? timeLeft(query.data, now) : null,
		isUnknown: isUnknownOrder(query.error) || isUnknownOrder(outcome?.error),
		statusError: query.error,
		clickError: outcome?.error ?? null,
		checkoutUrl: outcome?.checkoutUrl,
		isPaying: pay.isPending,
		isCancelling: cancel.isPending,
		isBusy: pay.isPending || cancel.isPending || outcome?.error === null,
		isChecking: query.isFetching,
		/** Nothing asks again by itself, though there may be news. */
		hasStopped: (live || query.isError) && delayAfter(query) === false,
		startPayment,
		cancelOrder,
		checkAgain,
	};
}
