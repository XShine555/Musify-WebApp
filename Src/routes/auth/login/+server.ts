import { error, redirect } from '@sveltejs/kit';
import * as oidc from 'openid-client';

import type { RequestHandler } from '#route-types/auth/login';

import { createAuthorizationUrl } from '#lib/server/authorization';
import { getAuthSettings } from '#lib/server/config';
import { FLOW_COOKIES, getOidcConfig } from '#lib/server/oidc';
import { safeReturnTo } from '#lib/server/return-to';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const settings = getAuthSettings();

	if (new URL(settings.redirectUri).origin !== url.origin) {
		error(503, 'La URL de callback debe pertenecer al dominio de esta aplicación.');
	}

	const configuration = await getOidcConfig();
	const verifier = oidc.randomPKCECodeVerifier();
	const state = oidc.randomState();
	const nonce = oidc.randomNonce();

	const values = {
		state,
		verifier,
		nonce,
		returnTo: safeReturnTo(url.searchParams.get('returnTo'))
	};

	for (const key of Object.keys(values) as (keyof typeof values)[]) {
		cookies.set(FLOW_COOKIES[key], values[key], {
			path: '/',
			httpOnly: true,
			secure: url.protocol === 'https:',
			sameSite: 'lax',
			maxAge: 600
		});
	}

	const authorizationUrl = await createAuthorizationUrl(configuration, {
		redirectUri: settings.redirectUri,
		scope: settings.scope,
		verifier,
		state,
		nonce,
		isRegistration: url.searchParams.get('mode') === 'register'
	});

	redirect(302, authorizationUrl.href, { external: [new URL(settings.issuer).origin] });
};
