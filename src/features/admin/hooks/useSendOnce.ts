import {
	type MutateOptions,
	type UseMutationOptions,
	useIsMutating,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";

/**
 * A form's mutation that isn't sent again while it's under way. Disabling the button isn't enough: a
 * second click can come before the page shows it.
 */
export function useSendOnce<TData, TVariables, TContext>(
	options: UseMutationOptions<TData, Error, TVariables, TContext>,
) {
	const client = useQueryClient();
	const mutation = useMutation(options);
	const isUnderWay = () =>
		client.isMutating({ mutationKey: options.mutationKey }) > 0;
	const send = (
		variables: TVariables,
		callbacks?: MutateOptions<TData, Error, TVariables, TContext>,
	) => {
		if (!isUnderWay()) mutation.mutate(variables, callbacks);
	};
	// While it's under way, a reset would make the form miss how it went
	const reset = () => {
		if (!isUnderWay()) mutation.reset();
	};
	// Also one that was sent before this form opened: without it, `send` would do nothing and not show why
	const isPending = useIsMutating({ mutationKey: options.mutationKey }) > 0;
	return { ...mutation, isPending, send, reset };
}
