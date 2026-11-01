import type { Handle } from '@sveltejs/kit/hooks';
import { getAuthSettings, isAuthConfigured } from '#lib/server/config';
import { refreshSession } from '#lib/server/oidc';
import {
	clearSessionCookie,
	createSessionCodec,
	readSessionCookie,
	writeSessionCookie
} from '#lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.accessToken = null;
	const token = readSessionCookie(event.cookies);
	if (token) {
		if (!isAuthConfigured()) {
			clearSessionCookie(event.cookies);
		} else {
			const codec = createSessionCodec(getAuthSettings().sessionSecret);
			let session = await codec.decode(token);
			if (session && session.expiresAt <= Math.floor(Date.now() / 1000) + 30) {
				session = await refreshSession(session);
				if (session) writeSessionCookie(event.cookies, await codec.encode(session), event.url);
			}
			if (session) {
				event.locals.user = session.user;
				event.locals.accessToken = session.accessToken;
			} else {
				clearSessionCookie(event.cookies);
			}
		}
	}
	return resolve(event);
};
