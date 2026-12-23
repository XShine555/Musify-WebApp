import type { Cookies } from '@sveltejs/kit';

import type { SessionUser } from '#lib/types/auth';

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

export const DEMO_USER: SessionUser = {
	sub: '1000',
	name: 'ZITADEL Admin',
	email: '',
	picture: ''
};

/**
 * The sample user of demo mode, or null to preview it signed out. `?demoSession=signed-out` turns
 * that on and `?demoSession=signed-in` turns it off; a cookie keeps the choice between pages.
 */
export function readDemoUser({ url, cookies }: DemoSessionRequest): SessionUser | null {
	const requestedSession = parseDemoSession(url.searchParams.get(DEMO_SESSION_PARAMETER));

	if (requestedSession) {
		cookies.set(DEMO_SESSION_COOKIE, requestedSession, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: false
		});
	}

	const demoSession = requestedSession ?? parseDemoSession(cookies.get(DEMO_SESSION_COOKIE));

	return demoSession === 'signed-out' ? null : { ...DEMO_USER };
}
