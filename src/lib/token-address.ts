/** Whether the page's address holds a token, which is all it takes to use the order, ticket or account behind it. */
export function hasTokenInAddress(search: object) {
	return "token" in search;
}
