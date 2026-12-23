import * as env from '$app/env/private';
import { dev } from '$app/env';
import { error } from '@sveltejs/kit';

export function isDemoMode(): boolean {
	return dev && env.DEMO;
}

export function isAuthConfigured(): boolean {
	return Boolean(
		env.ZITADEL_ISSUER &&
		env.ZITADEL_CLIENT_ID &&
		env.AUTH_REDIRECT_URI &&
		env.AUTH_POST_LOGOUT_URI &&
		env.SESSION_SECRET
	);
}

function requireSetting(value: string | undefined, name: string): string {
	if (!value) {
		error(503, `The ${name} setting is missing on the server.`);
	}

	return value;
}

export function getAuthSettings() {
	if (!isAuthConfigured()) {
		error(503, 'The Zitadel connection is not configured yet.');
	}

	return {
		issuer: requireSetting(env.ZITADEL_ISSUER, 'ZITADEL_ISSUER'),
		clientId: requireSetting(env.ZITADEL_CLIENT_ID, 'ZITADEL_CLIENT_ID'),
		clientSecret: env.ZITADEL_CLIENT_SECRET,
		redirectUri: requireSetting(env.AUTH_REDIRECT_URI, 'AUTH_REDIRECT_URI'),
		postLogoutUri: requireSetting(env.AUTH_POST_LOGOUT_URI, 'AUTH_POST_LOGOUT_URI'),
		scope: env.OIDC_SCOPE ?? 'openid profile email offline_access',
		allowInsecureHttp: dev || env.AUTH_ALLOW_INSECURE_HTTP,
		sessionSecret: requireSetting(env.SESSION_SECRET, 'SESSION_SECRET')
	};
}

/** Not a real host: `handleFetch` answers its requests from sample data. */
const DEMO_API_URL = 'http://demo-api.invalid';

export function getApiBaseUrl(): string {
	if (isDemoMode()) {
		return DEMO_API_URL;
	}

	return requireSetting(env.API_BASE_URL, 'API_BASE_URL').replace(/\/+$/, '');
}
