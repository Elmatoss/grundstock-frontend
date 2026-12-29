import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
	currentEditionQueryOptions,
	isOutcomeUnknown,
} from "#/features/shop/api/shop";
import { isTransferOffered } from "#/features/shop/lib/transferOffer";
import { useNow } from "#/features/timetable/hooks/useNow";
import { isApiError } from "#/lib/api/errors";
import {
	cancelOrderMutationOptions,
	orderKeys,
	orderStatusQueryOptions,
	payOrderMutationOptions,
} from "../api/order";
import { clickErrorText, isOutdated, isUnderWay } from "../lib/clickOutcome";
import { holdOf, timeLeft } from "../lib/hold";
import { leaveFor } from "../lib/leaveFor";
import { orderView } from "../lib/orderView";
import { isUnknownOrder, pollDelay } from "../lib/polling";
import { isPastDue } from "../lib/transfer";
import type {
	ClickOutcome,
	OrderAccess,
	OrderAnswer,
	PayMethod,
} from "../types";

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
	const [picked, setPicked] = useState<PayMethod>("online");
	const [isTransferRefused, setIsTransferRefused] = useState(false);
	// The answer the polling counts from; null starts it over with the next render
	const [polling, setPolling] = useState<{
		phase: string;
		since: number;
	} | null>(null);

	const describe = (state: AskedState) => {
		const answer = state.data;
		if (!answer) return null;
		const isSoldOut = isApiError(outcome?.error, "SOLD_OUT");
		const isRefused = isSoldOut || isApiError(outcome?.error, "CONFLICT");
		const refusedAfter = outcome && isRefused ? outcome.count : null;
		return orderView(answer.order, {
			hold: holdOf(answer, now, refusedAfter),
			isUnderWay: isUnderWay(outcome, answer.order),
			isConfirming:
				answer.isOpenSinceFirst && countAnswers(state) <= CONFIRMING_ANSWERS,
			isPastDue: isPastDue(answer, now),
			isSoldOut,
		});
	};
	// Off to Mollie, unless the buyer stops that: then the status says what's possible again
	const isLeaving = outcome?.checkoutUrl !== undefined;
	// Its answer got lost: a transfer that was started may only show after the next answers
	const mayHaveStarted =
		outcome?.chosen === "transfer" && isOutcomeUnknown(outcome.error);
	const isLive = (state: AskedState) => {
		const shown = describe(state);
		if (!shown) return false;
		return isLeaving || shown.live || (mayHaveStarted && shown.pay === "start");
	};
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
	const phase = isLeaving
		? "leaving"
		: view?.live
			? view.kind
			: live
				? "lost"
				: "still";
	if (polling?.phase !== phase) {
		setPolling({ phase, since: countAnswers(query) });
	}
	if (outcome && query.data && isOutdated(outcome, query.data, now)) {
		setOutcome(null);
	}

	const edition = useQuery({
		...currentEditionQueryOptions,
		enabled: view?.pay === "start",
	});
	const canTransfer =
		view?.pay === "start" &&
		!isTransferRefused &&
		isTransferOffered(edition.data, now);
	const method = canTransfer ? picked : "online";
	// Not longer than the first try: a click before it would pay online without having been asked
	const isChoiceLoading = edition.isLoading && edition.failureCount === 0;

	const checkAgain = () => {
		setPolling(null);
		void query.refetch();
	};

	// Two clicks in a row come before the buttons are disabled
	const isActing = () =>
		queryClient.isMutating({ mutationKey: orderKeys.all }) > 0;

	const settle = (result: Omit<ClickOutcome, "at" | "count">) => {
		const answer = queryClient.getQueryData(
			orderStatusQueryOptions(access).queryKey,
		);
		setOutcome({ at: Date.now(), count: answer?.count ?? 0, ...result });
	};

	// Asks for the status too: without an answer, the click may have gone through all the same
	const onError = (error: unknown, chosen?: PayMethod) => {
		settle({ error, chosen });
		checkAgain();
	};

	const startPayment = () => {
		if (isActing()) return;
		setOutcome(null);
		const chosen = view?.pay === "start" ? method : undefined;
		const goingBackTo = view?.pay === "bank_details" ? "transfer" : "online";
		pay.mutate(
			{ ...access, method: chosen ?? goingBackTo },
			{
				onSuccess: ({ checkoutUrl }) => {
					settle({ error: null, checkoutUrl });
					leaveFor(checkoutUrl);
				},
				onError: (error) => {
					if (isApiError(error, "TRANSFER_UNAVAILABLE")) {
						setIsTransferRefused(true);
					}
					// Its other order still waits: the next click pays this one online
					if (isApiError(error, "TRANSFER_OPEN")) setPicked("online");
					onError(error, chosen);
				},
			},
		);
	};

	const cancelOrder = () => {
		if (isActing()) return;
		setOutcome(null);
		cancel.mutate(access, {
			onSuccess: () => {
				settle({ error: null });
				checkAgain();
			},
			onError: (error) => onError(error),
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
		clickError:
			view && outcome?.error ? clickErrorText(outcome, view) : undefined,
		checkoutUrl: outcome?.checkoutUrl,
		canTransfer,
		isChoiceLoading,
		method,
		pickMethod: setPicked,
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
