import * as env from '$app/env/private';
import { dev } from '$app/env';
import { error } from '@sveltejs/kit';

export function isLayoutPreviewEnabled(): boolean {
	return dev && env.HOME_LAYOUT_PREVIEW === 'true';
}

export function isAuthConfigured(): boolean {
	return Boolean(
		env.ZITADEL_ISSUER &&
		env.ZITADEL_CLIENT_ID &&
		env.AUTH_REDIRECT_URI &&
		env.AUTH_POST_LOGOUT_URI &&
		env.SESSION_SECRET &&
		env.SESSION_SECRET.length >= 32
	);
}

function requireHttpUrl(value: string | undefined, name: string): string {
	if (!value) {
		error(503, `Falta configurar ${name} en el servidor.`);
	}

	try {
		const url = new URL(value);
		if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
			throw new Error();
		}

		return url.href;
	} catch {
		error(503, `La configuración ${name} no es una URL HTTP válida.`);
	}
}

export function getAuthSettings() {
	const clientId = env.ZITADEL_CLIENT_ID;
	const sessionSecret = env.SESSION_SECRET;

	if (!isAuthConfigured() || !clientId || !sessionSecret) {
		error(503, 'La conexión con Zitadel todavía no está configurada.');
	}

	return {
		issuer: requireHttpUrl(env.ZITADEL_ISSUER, 'ZITADEL_ISSUER'),
		clientId,
		clientSecret: env.ZITADEL_CLIENT_SECRET || undefined,
		redirectUri: requireHttpUrl(env.AUTH_REDIRECT_URI, 'AUTH_REDIRECT_URI'),
		postLogoutUri: requireHttpUrl(env.AUTH_POST_LOGOUT_URI, 'AUTH_POST_LOGOUT_URI'),
		scope: env.OIDC_SCOPE || 'openid profile email offline_access',
		allowInsecureHttp: dev || env.AUTH_ALLOW_INSECURE_HTTP === 'true',
		sessionSecret
	};
}

export function getApiBaseUrl(): string {
	return requireHttpUrl(env.API_BASE_URL, 'API_BASE_URL').replace(/\/+$/, '');
}
