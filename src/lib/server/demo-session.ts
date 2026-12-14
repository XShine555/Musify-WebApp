import type { Cookies } from '@sveltejs/kit';

import { isDemoMode } from '#lib/server/config';

type DemoSession = 'signed-in' | 'signed-out';

type DemoSessionRequest = {
	url: URL;
	cookies: Cookies;
};

const DEMO_SESSION_PARAMETER = 'demoSession';
const DEMO_SESSION_COOKIE = 'musify-demo-session';

function parseDemoSession(value: string | null | undefined): DemoSession | null {
	return value === 'signed-in' || value === 'signed-out' ? value : null;
}

// Demo mode can preview its fixtures signed out. `?demoSession=signed-out` turns it on and
// `?demoSession=signed-in` turns it off; the choice is kept in a cookie so it survives navigation.
export function isSignedOutDemo({ url, cookies }: DemoSessionRequest): boolean {
	if (!isDemoMode()) {
		return false;
	}

	const requestedSession = parseDemoSession(url.searchParams.get(DEMO_SESSION_PARAMETER));
	if (requestedSession) {
		cookies.set(DEMO_SESSION_COOKIE, requestedSession, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: false
		});

		return requestedSession === 'signed-out';
	}

	return parseDemoSession(cookies.get(DEMO_SESSION_COOKIE)) === 'signed-out';
}

/** True for the development demo without a session, which shows illustrative fixtures. */
export function isIllustrativeRequest(locals: Pick<App.Locals, 'user'>): boolean {
	return isDemoMode() && !locals.user;
}
