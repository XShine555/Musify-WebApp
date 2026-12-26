import { generateKeyPair, SignJWT } from 'jose';
import * as oidc from 'openid-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createSessionCodec, SESSION_COOKIE } from '#lib/server/session';
import type { Session } from '#lib/types/auth';
import { APP_ORIGIN, CookieJar, createEvent, respond } from '#tests/support/server-events';

const ISSUER = 'https://identity.example';
const CLIENT_ID = 'musify-web';
const FLOW_COOKIES = {
	musify_web_app_oidc_state: 'expected-state',
	musify_web_app_oidc_verifier: 'v'.repeat(43),
	musify_web_app_oidc_nonce: 'expected-nonce',
	musify_web_app_oidc_return: '/library?q=indie'
};
const CONFIGURED_ENVIRONMENT = {
	DEMO: false,
	ZITADEL_ISSUER: ISSUER,
	ZITADEL_CLIENT_ID: CLIENT_ID,
	ZITADEL_CLIENT_SECRET: 'client-secret',
	AUTH_REDIRECT_URI: `${APP_ORIGIN}/auth/callback`,
	AUTH_POST_LOGOUT_URI: `${APP_ORIGIN}/`,
	AUTH_ALLOW_INSECURE_HTTP: false,
	OIDC_SCOPE: undefined as string | undefined,
	SESSION_SECRET: 'a-session-secret-for-tests-only-123456789' as string | undefined
};

const environment = vi.hoisted(() => ({}) as Record<string, unknown>);
const discover = vi.hoisted(() => vi.fn<() => Promise<oidc.Configuration>>());

vi.mock('$app/env', () => ({ dev: false }));
vi.mock('$app/env/private', () => environment);
vi.mock('openid-client', async (importOriginal) => ({
	...(await importOriginal<typeof oidc>()),
	discovery: discover
}));

const { privateKey } = await generateKeyPair('RS256');

function signIdToken(claims: Record<string, unknown> = {}): Promise<string> {
	return new SignJWT({
		iss: ISSUER,
		aud: CLIENT_ID,
		sub: '42',
		nonce: 'expected-nonce',
		name: 'Alex',
		email: 'alex@example.com',
		...claims
	})
		.setProtectedHeader({ alg: 'RS256' })
		.setIssuedAt()
		.setExpirationTime('1h')
		.sign(privateKey);
}

/** Makes the identity provider answer the code exchange with these tokens. */
function issueTokens(tokens: Record<string, unknown>) {
	const exchanges: URLSearchParams[] = [];
	const configuration = new oidc.Configuration(
		{
			issuer: ISSUER,
			authorization_endpoint: `${ISSUER}/authorize`,
			token_endpoint: `${ISSUER}/token`,
			end_session_endpoint: `${ISSUER}/logout`
		},
		CLIENT_ID,
		'client-secret'
	);
	configuration[oidc.customFetch] = async (_url, options) => {
		exchanges.push(new URLSearchParams(String(options.body)));

		return Response.json({
			access_token: 'new-access-token',
			refresh_token: 'new-refresh-token',
			token_type: 'Bearer',
			expires_in: 600,
			...tokens
		});
	};

	discover.mockResolvedValue(configuration);

	return exchanges;
}

async function visit(path: string, options: { cookies?: CookieJar; method?: string } = {}) {
	const { cookies = new CookieJar(), method = 'GET' } = options;
	const { pathname } = new URL(path, APP_ORIGIN);
	const routes = import.meta.glob<Record<string, unknown>>('/src/routes/auth/*/+server.ts');
	const route = await routes[`/src/routes${pathname}/+server.ts`]();
	const event = createEvent({ path, method, cookies, visitor: 'anonymous' });
	const { response } = await respond(route[method], event);

	return { response, cookies };
}

function readSession(cookies: CookieJar): Promise<Session | null> {
	return createSessionCodec(String(CONFIGURED_ENVIRONMENT.SESSION_SECRET)).decode(
		cookies.get(SESSION_COOKIE)
	);
}

beforeEach(() => {
	// The provider is discovered once per server, so each test starts another one.
	vi.resetModules();
	discover.mockReset();
	Object.assign(environment, CONFIGURED_ENVIRONMENT);
	issueTokens({});
});

describe('Sign-in request', () => {
	it('sends the visitor to the provider and keeps the secrets of the flow in private cookies', async () => {
		const { response, cookies } = await visit('/auth/login?returnTo=/library');
		const authorization = new URL(String(response.headers.get('location')));
		const parameters = authorization.searchParams;

		expect(response.status).toBe(302);
		expect(authorization.origin).toBe(ISSUER);
		expect(parameters.get('redirect_uri')).toBe(`${APP_ORIGIN}/auth/callback`);
		expect(parameters.get('code_challenge_method')).toBe('S256');
		expect(parameters.get('state')).toBe(cookies.get('musify_web_app_oidc_state'));
		expect(parameters.get('nonce')).toBe(cookies.get('musify_web_app_oidc_nonce'));
		expect(cookies.get('musify_web_app_oidc_return')).toBe('/library');
		expect(authorization.href).not.toContain(cookies.get('musify_web_app_oidc_verifier'));
		expect(cookies.options.size).toBe(4);

		for (const options of cookies.options.values()) {
			expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax' });
		}
	});

	it('does not remember an external destination', async () => {
		const { cookies } = await visit('/auth/login?returnTo=https://evil.example');

		expect(cookies.get('musify_web_app_oidc_return')).toBe('/');
	});

	it.each([
		[
			'the callback belongs to another origin',
			{ AUTH_REDIRECT_URI: 'https://old.example/auth/callback' }
		],
		['the provider has no HTTPS', { ZITADEL_ISSUER: 'http://identity.example' }],
		['the session secret is missing', { SESSION_SECRET: undefined }]
	])('answers 503 and starts nothing when %s', async (_description, settings) => {
		Object.assign(environment, settings);

		const { response, cookies } = await visit('/auth/login');

		expect(response.status).toBe(503);
		expect(discover).not.toHaveBeenCalled();
		expect(cookies.values.size).toBe(0);
	});
});

describe('Sign-in callback', () => {
	const path = '/auth/callback?code=one-time-code&state=expected-state';

	it('starts an encrypted session, returns to the page and forgets the flow', async () => {
		const exchanges = issueTokens({ id_token: await signIdToken() });
		const { response, cookies } = await visit(path, { cookies: new CookieJar(FLOW_COOKIES) });

		expect(response.status).toBe(303);
		expect(response.headers.get('location')).toBe('/library?q=indie');
		expect([...cookies.values.keys()]).toEqual([SESSION_COOKIE]);
		expect(cookies.options.get(SESSION_COOKIE)).toMatchObject({
			httpOnly: true,
			secure: true,
			sameSite: 'lax'
		});
		expect(await readSession(cookies)).toMatchObject({
			user: { sub: '42', name: 'Alex', email: 'alex@example.com' },
			accessToken: 'new-access-token',
			refreshToken: 'new-refresh-token'
		});
		expect(exchanges).toHaveLength(1);
		expect(Object.fromEntries(exchanges[0])).toMatchObject({
			code: 'one-time-code',
			code_verifier: FLOW_COOKIES.musify_web_app_oidc_verifier,
			redirect_uri: `${APP_ORIGIN}/auth/callback`
		});
	});

	it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/auth/login'])(
		'returns Home instead of to %s',
		async (returnTo) => {
			issueTokens({ id_token: await signIdToken() });
			const { response } = await visit(path, {
				cookies: new CookieJar({ ...FLOW_COOKIES, musify_web_app_oidc_return: returnTo })
			});

			expect(response.status).toBe(303);
			expect(response.headers.get('location')).toBe('/');
		}
	);

	it.each([
		{ problem: 'the state is another one', query: 'code=one-time-code&state=forged' },
		{ problem: 'the state is missing', query: 'code=one-time-code' },
		{ problem: 'the provider refuses', query: 'error=access_denied&state=expected-state' },
		{ problem: 'the nonce is another one', claims: { nonce: 'replayed' } },
		{ problem: 'the nonce is missing', claims: { nonce: undefined } },
		{ problem: 'the identity is for another application', claims: { aud: 'other-client' } },
		{ problem: 'the identity comes from another issuer', claims: { iss: 'https://evil.example' } }
	])('starts no session when $problem', async ({ query, claims }) => {
		issueTokens({ id_token: await signIdToken(claims) });

		const { response, cookies } = await visit(query ? `/auth/callback?${query}` : path, {
			cookies: new CookieJar(FLOW_COOKIES)
		});

		expect(response.status).toBe(401);
		expect(cookies.values.size).toBe(0);
	});

	it('starts no session without the identity of the user', async () => {
		issueTokens({});

		const { response, cookies } = await visit(path, { cookies: new CookieJar(FLOW_COOKIES) });

		expect(response.status).toBe(401);
		expect(cookies.values.size).toBe(0);
	});

	it.each([
		'musify_web_app_oidc_state',
		'musify_web_app_oidc_verifier',
		'musify_web_app_oidc_nonce'
	])('asks to sign in again without the %s cookie', async (name) => {
		const exchanges = issueTokens({ id_token: await signIdToken() });
		const cookies = new CookieJar(FLOW_COOKIES);
		cookies.delete(name);

		const { response } = await visit(path, { cookies });

		expect(response.status).toBe(400);
		expect(cookies.values.size).toBe(0);
		expect(exchanges).toEqual([]);
	});
});

describe('Sign-out', () => {
	async function createSignedInCookies(): Promise<CookieJar> {
		const session: Session = {
			user: { sub: '42', name: 'Alex', email: '', picture: '' },
			accessToken: 'access-token',
			idToken: 'id-token',
			expiresAt: Math.floor(Date.now() / 1000) + 3600
		};
		const codec = createSessionCodec(String(CONFIGURED_ENVIRONMENT.SESSION_SECRET));

		return new CookieJar({ [SESSION_COOKIE]: await codec.encode(session) });
	}

	it('ends the session here and at the provider', async () => {
		const cookies = await createSignedInCookies();
		const { response } = await visit('/auth/logout', { method: 'POST', cookies });
		const destination = new URL(String(response.headers.get('location')));

		expect(response.status).toBe(303);
		expect(destination.origin).toBe(ISSUER);
		expect(destination.searchParams.get('id_token_hint')).toBe('id-token');
		expect(destination.searchParams.get('post_logout_redirect_uri')).toBe(`${APP_ORIGIN}/`);
		expect(cookies.values.size).toBe(0);
	});

	it.each([
		['there is no session', () => new CookieJar(), {}],
		['the session cannot be read', () => new CookieJar({ [SESSION_COOKIE]: 'damaged' }), {}],
		['the provider is not configured', createSignedInCookies, { ZITADEL_ISSUER: undefined }]
	])('returns Home when %s', async (_description, createCookies, settings) => {
		Object.assign(environment, settings);
		const cookies = await createCookies();
		const { response } = await visit('/auth/logout', { method: 'POST', cookies });

		expect(response.status).toBe(303);
		expect(response.headers.get('location')).toBe('/');
		expect(cookies.values.size).toBe(0);
	});

	it('cannot be started by a link', async () => {
		const logout = await import('#routes/auth/logout/+server.ts');

		expect(Object.keys(logout)).toEqual(['POST']);
	});
});
