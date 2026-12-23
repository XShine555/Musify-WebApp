import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';

import { getAuthSettings, isAuthConfigured, isDemoMode } from '#lib/server/config';
import { refreshSession } from '#lib/server/oidc';
import { hasAdministratorRole } from '#lib/server/roles';
import {
	clearSessionCookie,
	getSessionCodec,
	readSessionCookie,
	writeSessionCookie
} from '#lib/server/session';

// A session this close to expiring is refreshed before the request uses its access token.
const TOKEN_REFRESH_MARGIN_SECONDS = 30;

async function restoreSession(event: RequestEvent): Promise<void> {
	const token = isDemoMode() ? null : readSessionCookie(event.cookies);

	if (!token) {
		return;
	}

	if (!isAuthConfigured()) {
		clearSessionCookie(event.cookies);

		return;
	}

	const codec = getSessionCodec(getAuthSettings().sessionSecret);
	let session = await codec.decode(token);

	if (!session) {
		clearSessionCookie(event.cookies);

		return;
	}

	const nowSeconds = Math.floor(Date.now() / 1000);

	if (session.expiresAt <= nowSeconds + TOKEN_REFRESH_MARGIN_SECONDS) {
		const refresh = await refreshSession(session);

		if (refresh.status === 'rejected') {
			clearSessionCookie(event.cookies);

			return;
		}

		if (refresh.status === 'refreshed') {
			session = refresh.session;
			writeSessionCookie(event.cookies, await codec.encode(session), event.url);
		} else if (session.expiresAt <= nowSeconds) {
			// The provider is unreachable: this request goes without a session, but the cookie stays so
			// a later request can refresh it.
			return;
		}
	}

	event.locals.user = session.user;
	event.locals.accessToken = session.accessToken;
	event.locals.accessTokenExpiresAt = session.expiresAt;
	event.locals.isAdministrator = hasAdministratorRole(session.accessToken);
}

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.accessToken = null;
	event.locals.accessTokenExpiresAt = null;
	event.locals.isAdministrator = false;

	await restoreSession(event);

	return resolve(event);
};
