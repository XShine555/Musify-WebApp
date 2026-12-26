import * as oidc from 'openid-client';
import type { RequestEvent } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
	getSessionCodec,
	readSessionCookie,
	SESSION_COOKIE,
	writeSessionCookie
} from '#lib/server/session';
import type { Session } from '#lib/types/auth';
import { asCookies, CookieJar } from '#tests/support/server-events';

const SESSION_SECRET = 'a-session-secret-with-enough-characters';
const refreshTokenGrant = vi.hoisted(() => vi.fn());

vi.mock('#lib/server/config', () => ({
	getAuthSettings: () => ({
		issuer: 'https://identity.example',
		clientId: 'web',
		allowInsecureHttp: false,
		sessionSecret: 'a-session-secret-with-enough-characters'
	}),
	isAuthConfigured: () => true,
	isDemoMode: () => false
}));
vi.mock('$app/env', () => ({ dev: false }));
vi.mock('openid-client', async (importOriginal) => ({
	...(await importOriginal<typeof oidc>()),
	discovery: async () => ({}),
	refreshTokenGrant
}));

const { handle } = await import('../src/hooks.server');

const url = new URL('https://app.example/');

function createSession(refreshToken: string | undefined, secondsLeft: number): Session {
	return {
		user: { sub: '42', name: 'Alex', email: '', picture: '' },
		accessToken: 'old-access',
		refreshToken,
		idToken: 'id',
		expiresAt: Math.floor(Date.now() / 1000) + secondsLeft
	};
}

async function sendRequest(session: Session) {
	const cookies = new CookieJar();
	writeSessionCookie(
		asCookies(cookies),
		await getSessionCodec(SESSION_SECRET).encode(session),
		url
	);

	return handleRequest(cookies);
}

async function handleRequest(cookies: CookieJar) {
	const event = { cookies, url, locals: {} } as unknown as RequestEvent;
	await handle({ event, resolve: async () => new Response() });

	const stored = await getSessionCodec(SESSION_SECRET).decode(
		readSessionCookie(asCookies(cookies))
	);

	return { user: event.locals.user, accessToken: event.locals.accessToken, stored };
}

function createTokens(accessToken: string) {
	return {
		access_token: accessToken,
		refresh_token: 'rotated',
		id_token: 'id',
		expires_in: 3600,
		claims: () => ({ sub: '42' })
	};
}

function createInvalidGrant() {
	return new oidc.ResponseBodyError('invalid grant', {
		cause: { error: 'invalid_grant' },
		response: new Response(null, { status: 400 })
	});
}

beforeEach(() => {
	refreshTokenGrant.mockReset();
	vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('Session refresh', () => {
	it('answers a late request that still carries the replaced refresh token', async () => {
		refreshTokenGrant
			.mockResolvedValueOnce(createTokens('new-access'))
			.mockRejectedValue(createInvalidGrant());

		const session = createSession('single-use', 0);
		const [first, concurrent] = await Promise.all([sendRequest(session), sendRequest(session)]);
		const late = await sendRequest(session);

		for (const result of [first, concurrent, late]) {
			expect(result.accessToken).toBe('new-access');
			expect(result.stored?.refreshToken).toBe('rotated');
		}

		expect(refreshTokenGrant).toHaveBeenCalledOnce();
	});

	it('ends the session when the provider rejects the refresh token', async () => {
		refreshTokenGrant.mockRejectedValue(createInvalidGrant());

		const result = await sendRequest(createSession('revoked', 0));

		expect(result.accessToken).toBeNull();
		expect(result.stored).toBeNull();
	});

	it('keeps the session through a provider outage and refreshes it afterwards', async () => {
		refreshTokenGrant
			.mockRejectedValueOnce(new TypeError('fetch failed'))
			.mockRejectedValueOnce(new TypeError('fetch failed'))
			.mockResolvedValueOnce(createTokens('new-access'));

		const stillValid = await sendRequest(createSession('outage', 20));
		expect(stillValid.accessToken).toBe('old-access');

		const expired = await sendRequest(createSession('outage', 0));
		expect(expired.accessToken).toBeNull();
		expect(expired.stored?.refreshToken).toBe('outage');

		const recovered = await sendRequest(createSession('outage', 0));
		expect(recovered.accessToken).toBe('new-access');
	});

	it('ends an expired session that has no refresh token', async () => {
		const result = await sendRequest(createSession(undefined, 0));

		expect(result).toEqual({ user: null, accessToken: null, stored: null });
		expect(refreshTokenGrant).not.toHaveBeenCalled();
	});

	it('treats a damaged cookie as signed out and removes it', async () => {
		const cookies = new CookieJar({ [SESSION_COOKIE]: 'invalid-cookie', musify_theme: 'light' });
		const result = await handleRequest(cookies);

		expect(result).toEqual({ user: null, accessToken: null, stored: null });
		expect([...cookies.values.keys()]).toEqual(['musify_theme']);
	});
});
