import { error, redirect } from '@sveltejs/kit';
import * as oidc from 'openid-client';
import type { RequestHandler } from '#route-types/auth/logout';
import { getAuthSettings, isAuthConfigured } from '#lib/server/config';
import { getOidcConfig } from '#lib/server/oidc';
import { clearSessionCookie, createSessionCodec, readSessionCookie } from '#lib/server/session';

export const POST: RequestHandler = async ({ url, cookies, request }) => {
	if (request.headers.get('origin') !== url.origin) {
		error(403, 'Origen de la solicitud inválido.');
	}

	const token = readSessionCookie(cookies);
	clearSessionCookie(cookies);
	if (!isAuthConfigured() || !token) {
		redirect(303, '/');
	}

	const settings = getAuthSettings();
	const session = await createSessionCodec(settings.sessionSecret).decode(token);
	if (!session) {
		redirect(303, '/');
	}

	const config = await getOidcConfig();
	const destination = oidc.buildEndSessionUrl(config, {
		post_logout_redirect_uri: settings.postLogoutUri,
		id_token_hint: session.idToken
	});
	redirect(303, destination.href, { external: [new URL(settings.issuer).origin] });
};
