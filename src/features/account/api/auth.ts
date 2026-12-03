import { mutationOptions } from "@tanstack/react-query";
import { api, type Schemas } from "#/lib/api/client";
import { unwrap } from "#/lib/api/errors";
import { accountKeys, refreshAccount } from "./account";

export const loginMutationOptions = mutationOptions({
	mutationKey: ["auth", "login"],
	mutationFn: async (body: Schemas["SessionCreateDto"]) =>
		unwrap(await api.POST("/auth/login", { body })),
	onSuccess: (_data, _body, _result, { client }) => refreshAccount(client),
});

// Always 202, whether or not the address has an account
export const requestMagicLinkMutationOptions = mutationOptions({
	mutationKey: ["auth", "request-magic-link"],
	mutationFn: async (body: Schemas["MagicLinkCreateDto"]) =>
		unwrap(await api.POST("/auth/request-magic-link", { body })),
});

// Always 202: a new address gets the link that sets name and password, a known
// one a reminder. The locale is the mail's language.
export const registerMutationOptions = mutationOptions({
	mutationKey: ["auth", "register"],
	mutationFn: async (body: Schemas["RegistrationCreateDto"]) =>
		unwrap(await api.POST("/auth/register", { body })),
});

// The mailed tokens below sign this browser in, except the address change's,
// which works without a session (it may be opened on another device)
export const verifyEmailMutationOptions = mutationOptions({
	mutationKey: ["auth", "verify-email"],
	mutationFn: async (body: Schemas["EmailVerificationCreateDto"]) =>
		unwrap(await api.POST("/auth/verify-email", { body })),
	onSuccess: (_data, _body, _result, { client }) => refreshAccount(client),
});

export const consumeMagicLinkMutationOptions = mutationOptions({
	mutationKey: ["auth", "consume-magic-link"],
	mutationFn: async (body: Schemas["MagicLinkConsumeDto"]) =>
		unwrap(await api.POST("/auth/consume-magic-link", { body })),
	onSuccess: (_data, _body, _result, { client }) => refreshAccount(client),
});

// Always 202, whether or not the address has an account
export const forgotPasswordMutationOptions = mutationOptions({
	mutationKey: ["auth", "forgot-password"],
	mutationFn: async (body: Schemas["PasswordResetCreateDto"]) =>
		unwrap(await api.POST("/auth/forgot-password", { body })),
});

export const resetPasswordMutationOptions = mutationOptions({
	mutationKey: ["auth", "reset-password"],
	mutationFn: async (body: Schemas["PasswordResetCompleteDto"]) =>
		unwrap(await api.POST("/auth/reset-password", { body })),
	onSuccess: (_data, _body, _result, { client }) => refreshAccount(client),
});

export const confirmEmailChangeMutationOptions = mutationOptions({
	mutationKey: ["account", "email-change", "confirm"],
	mutationFn: async (body: Schemas["EmailChangeConfirmDto"]) =>
		unwrap(await api.POST("/account/email-change/confirm", { body })),
	// If this browser is the account's, its address just changed
	onSuccess: (_data, _body, _result, { client }) =>
		client.invalidateQueries({ queryKey: accountKeys.session }),
});

// The caller forgets the account once it has navigated away from the signed-in
// pages; doing it here would bounce the _protected layout to the login first
export const logoutMutationOptions = mutationOptions({
	mutationKey: ["auth", "logout"],
	mutationFn: async () => unwrap(await api.POST("/auth/logout")),
});

export const logoutEverywhereMutationOptions = mutationOptions({
	mutationKey: ["auth", "logout-everywhere"],
	mutationFn: async () => unwrap(await api.POST("/auth/logout-everywhere")),
});
