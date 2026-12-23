import * as oidc from 'openid-client';
import { error } from '@sveltejs/kit';

import { getAuthSettings } from '#lib/server/config';
import type { Session, SessionUser } from '#lib/types/auth';

/** Access token lifetime assumed when the provider omits `expires_in`. */
const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 3600;
/** How long a refresh result answers requests that still carry the replaced refresh token. */
const REFRESH_REUSE_WINDOW_MS = 60_000;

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

/** `rejected` ends the session; `unavailable` is a temporary failure that must not end it. */
type SessionRefresh =
	{ status: 'refreshed'; session: Session } | { status: 'rejected' } | { status: 'unavailable' };

const refreshesByToken = new Map<string, Promise<SessionRefresh>>();

// Zitadel accepts each refresh token once. Requests that left the browser before it stored the
// renewed cookie still carry the old token, so they share the result of the first refresh.
export async function refreshSession(session: Session): Promise<SessionRefresh> {
	const refreshToken = session.refreshToken;
	if (!refreshToken) {
		return { status: 'rejected' };
	}

	const known = refreshesByToken.get(refreshToken);
	if (known) {
		return known;
	}

	const refresh = requestRefreshedSession(session, refreshToken);
	refreshesByToken.set(refreshToken, refresh);

	const { status } = await refresh;
	if (status === 'refreshed') {
		setTimeout(() => refreshesByToken.delete(refreshToken), REFRESH_REUSE_WINDOW_MS).unref();
	} else {
		refreshesByToken.delete(refreshToken);
	}

	return refresh;
}

async function requestRefreshedSession(
	session: Session,
	refreshToken: string
): Promise<SessionRefresh> {
	try {
		const tokens = await oidc.refreshTokenGrant(await getOidcConfig(), refreshToken);
		const refreshed: Session = {
			user: toSessionUser(tokens.claims() ?? {}, session.user),
			accessToken: tokens.access_token,
			refreshToken: tokens.refresh_token ?? refreshToken,
			idToken: tokens.id_token ?? session.idToken,
			expiresAt:
				Math.floor(Date.now() / 1000) + (tokens.expires_in ?? DEFAULT_ACCESS_TOKEN_TTL_SECONDS)
		};

		return { status: 'refreshed', session: refreshed };
	} catch (error) {
		console.warn(
			`Refreshing the session of user ${session.user.sub} failed: ${error instanceof Error ? error.message : 'unknown error'}`
		);

		return { status: isInvalidGrant(error) ? 'rejected' : 'unavailable' };
	}
}

function isInvalidGrant(error: unknown): boolean {
	return error instanceof oidc.ResponseBodyError && error.error === 'invalid_grant';
}

export async function createAuthorizationUrl(
	configuration: oidc.Configuration,
	options: AuthorizationOptions
): Promise<URL> {
	const { redirectUri, scope, verifier, state, nonce } = options;
	const codeChallenge = await oidc.calculatePKCECodeChallenge(verifier);

	const parameters: Record<string, string> = {
		redirect_uri: redirectUri,
		scope,
		state,
		nonce,
		code_challenge: codeChallenge,
		code_challenge_method: 'S256'
	};

	return oidc.buildAuthorizationUrl(configuration, parameters);
}
