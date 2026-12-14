export const SIDEBAR_COOKIE = 'musify_sidebar';
export const SIDEBAR_COLLAPSED_VALUE = 'collapsed';
const SIDEBAR_EXPANDED_VALUE = 'expanded';
const SIDEBAR_COOKIE_MAX_AGE_SECONDS = 31_536_000;

/** Remembers the sidebar state so the server renders it the same way on the next request. */
export function writeSidebarCookie(options: { isCollapsed: boolean }): void {
	const value = options.isCollapsed ? SIDEBAR_COLLAPSED_VALUE : SIDEBAR_EXPANDED_VALUE;

	document.cookie = `${SIDEBAR_COOKIE}=${value}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}
