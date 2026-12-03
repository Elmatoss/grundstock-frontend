import createClient from "openapi-fetch";
import type { components, paths } from "./schema.gen";

// grundstock-backend, typed from its OpenAPI document (`pnpm gen:api`). The
// session cookie lives on the API's host and is HttpOnly: the browser sends it
// with `credentials: 'include'`, nothing here reads it — and a server render
// never has it, so every call that needs the session runs in the browser.
export const api = createClient<paths>({
	baseUrl: import.meta.env.VITE_API_URL,
	credentials: "include",
});

export type Schemas = components["schemas"];
