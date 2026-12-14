import * as oidc from 'openid-client';
import { error } from '@sveltejs/kit';

import { getAuthSettings } from '#lib/server/config';
import type { Session, SessionUser } from '#lib/types/auth';

/** Access token lifetime assumed when the provider omits `expires_in`. */
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 3600;

export const FLOW_COOKIES = {
	state: 'musify_web_app_oidc_state',
	verifier: 'musify_web_app_oidc_verifier',
	nonce: 'musify_web_app_oidc_nonce',
	returnTo: 'musify_web_app_oidc_return'
};

type AuthorizationOptions = {
	redirectUri: string;
	scope: string;
	verifier: string;
	state: string;
	nonce: string;
	isRegistration: boolean;
};

let discovery: Promise<oidc.Configuration> | undefined;

export function getOidcConfig(): Promise<oidc.Configuration> {
	discovery ??= (async () => {
		const settings = getAuthSettings();
		const issuer = new URL(settings.issuer);
		if (!settings.allowInsecureHttp && issuer.protocol !== 'https:') {
			error(
				503,
				'Zitadel requires HTTPS unless insecure HTTP is explicitly enabled for development.'
			);
		}

		return oidc.discovery(
			issuer,
			settings.clientId,
			settings.clientSecret,
			settings.clientSecret ? oidc.ClientSecretBasic(settings.clientSecret) : oidc.None(),
			settings.allowInsecureHttp && issuer.protocol === 'http:'
				? { execute: [oidc.allowInsecureRequests] }
				: undefined
		);
	})().catch((reason) => {
		discovery = undefined;
		throw reason;
	});

	return discovery;
}

export function toSessionUser(
	claims: Record<string, unknown>,
	fallback?: SessionUser
): SessionUser {
	const text = (key: string) => (typeof claims[key] === 'string' ? claims[key] : undefined);
	const sub = text('sub') ?? fallback?.sub;
	if (!sub) {
		error(401, 'Zitadel did not return a valid user identifier.');
	}

	return {
		sub,
		name: text('name') ?? text('preferred_username') ?? fallback?.name ?? sub,
		email: text('email') ?? fallback?.email ?? '',
		picture: text('picture') ?? fallback?.picture ?? ''
	};
}

const pendingRefreshes = new Map<string, Promise<Session | null>>();

export async function refreshSession(session: Session): Promise<Session | null> {
	const refreshToken = session.refreshToken;
	if (!refreshToken) {
		return null;
	}

	const pending = pendingRefreshes.get(refreshToken);
	if (pending) {
		return pending;
	}

	const refresh = requestRefreshedSession(session, refreshToken);
	pendingRefreshes.set(refreshToken, refresh);
	try {
		return await refresh;
	} finally {
		pendingRefreshes.delete(refreshToken);
	}
}

async function requestRefreshedSession(
	session: Session,
	refreshToken: string
): Promise<Session | null> {
	try {
		const tokens = await oidc.refreshTokenGrant(await getOidcConfig(), refreshToken);

		return {
			user: toSessionUser(tokens.claims() ?? {}, session.user),
			accessToken: tokens.access_token,
			refreshToken: tokens.refresh_token ?? refreshToken,
			idToken: tokens.id_token ?? session.idToken,
			expiresAt:
				Math.floor(Date.now() / 1000) + (tokens.expires_in ?? DEFAULT_ACCESS_TOKEN_TTL_SECONDS)
		};
	} catch (error) {
		console.warn(
			`Refreshing the session of user ${session.user.sub} failed: ${error instanceof Error ? error.message : 'unknown error'}`
		);

		return null;
	}
}

export async function createAuthorizationUrl(
	configuration: oidc.Configuration,
	options: AuthorizationOptions
): Promise<URL> {
	const { redirectUri, scope, verifier, state, nonce, isRegistration } = options;
	const codeChallenge = await oidc.calculatePKCECodeChallenge(verifier);

	const parameters: Record<string, string> = {
		redirect_uri: redirectUri,
		scope,
		state,
		nonce,
		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	};

	if (isRegistration) {
		parameters.prompt = 'create';
	}

	return oidc.buildAuthorizationUrl(configuration, parameters);
}
