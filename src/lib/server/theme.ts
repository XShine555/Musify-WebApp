import type { Cookies } from '@sveltejs/kit';

export type Theme = 'dark' | 'light';

const THEME_PARAMETER = 'theme';
const THEME_COOKIE = 'musify_theme';
const THEME_COOKIE_MAX_AGE_SECONDS = 31_536_000;

function parseTheme(value: string | null | undefined): Theme | null {
	return value === 'dark' || value === 'light' ? value : null;
}

/**
 * The theme of this browser. No screen offers the choice yet: opening any page with `?theme=light`
 * or `?theme=dark` stores it in a cookie, so links do not have to carry it.
 */
export function readTheme({ url, cookies }: { url: URL; cookies: Cookies }): Theme {
	const requestedTheme = parseTheme(url.searchParams.get(THEME_PARAMETER));

	if (requestedTheme) {
		cookies.set(THEME_COOKIE, requestedTheme, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: THEME_COOKIE_MAX_AGE_SECONDS
		});

		return requestedTheme;
	}

	return parseTheme(cookies.get(THEME_COOKIE)) ?? 'dark';
}
