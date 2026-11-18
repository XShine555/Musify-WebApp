import { error, redirect } from '@sveltejs/kit';
import * as oidc from 'openid-client';
import type { RequestHandler } from '#route-types/auth/callback';
import { getAuthSettings } from '#lib/server/config';
import { FLOW_COOKIES, getOidcConfig, toSessionUser } from '#lib/server/oidc';
import { createSessionCodec, writeSessionCookie } from '#lib/server/session';
import { safeReturnTo } from '#lib/server/return-to';
import type { Session } from '#lib/types/auth';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const verifier = cookies.get(FLOW_COOKIES.verifier);
	const state = cookies.get(FLOW_COOKIES.state);
	const nonce = cookies.get(FLOW_COOKIES.nonce);
	const returnTo = safeReturnTo(cookies.get(FLOW_COOKIES.returnTo));
	for (const name of Object.values(FLOW_COOKIES)) {
		cookies.delete(name, { path: '/' });
	}

	if (!verifier || !state || !nonce) {
		error(400, 'La solicitud de acceso ha caducado. Inicia sesión de nuevo.');
	}

	const config = await getOidcConfig();
	let tokens;
	try {
		tokens = await oidc.authorizationCodeGrant(config, url, {
			pkceCodeVerifier: verifier,
			expectedState: state,
			expectedNonce: nonce,
			idTokenExpected: true
		});
	} catch {
		error(401, 'No se pudo verificar el acceso con Zitadel. Inicia sesión de nuevo.');
	}

	const claims = tokens.claims();
	if (!claims || !tokens.id_token) {
		error(401, 'Zitadel no devolvió la identidad del usuario.');
	}

	const session: Session = {
		user: toSessionUser(claims),
		accessToken: tokens.access_token,
		refreshToken: tokens.refresh_token,
		idToken: tokens.id_token,
		expiresAt: Math.floor(Date.now() / 1000) + (tokens.expires_in ?? 3600)
	};
	const codec = createSessionCodec(getAuthSettings().sessionSecret);
	writeSessionCookie(cookies, await codec.encode(session), url);
	redirect(303, returnTo);
};
