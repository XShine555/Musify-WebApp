import { createHash } from 'node:crypto';
import * as oidc from 'openid-client';
import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/server/config', () => ({ getAuthSettings: () => ({}) }));

const { createAuthorizationUrl } = await import('#lib/server/oidc');

const configuration = new oidc.Configuration(
	{
		issuer: 'https://identity.example',
		authorization_endpoint: 'https://identity.example/authorize'
	},
	'existing-web-client'
);

describe('OIDC authorization requests', () => {
	it.each([false, true])(
		'preserves security parameters for registration=%s',
		async (isRegistration) => {
			const verifier = oidc.randomPKCECodeVerifier();
			const state = oidc.randomState();
			const nonce = oidc.randomNonce();
			const authorizationUrl = await createAuthorizationUrl(configuration, {
				redirectUri: 'http://localhost:5174/auth/callback',
				scope: 'openid profile email offline_access',
				verifier,
				state,
				nonce,
				isRegistration
			});

			const parameters = authorizationUrl.searchParams;
			const expectedChallenge = createHash('sha256').update(verifier).digest('base64url');

			expect(authorizationUrl.origin).toBe('https://identity.example');
			expect(parameters.get('client_id')).toBe('existing-web-client');
			expect(parameters.get('response_type')).toBe('code');
			expect(parameters.get('redirect_uri')).toBe('http://localhost:5174/auth/callback');
			expect(parameters.get('scope')).toBe('openid profile email offline_access');
			expect(parameters.get('state')).toBe(state);
			expect(parameters.get('nonce')).toBe(nonce);
			expect(parameters.get('code_challenge_method')).toBe('S256');
			expect(parameters.get('code_challenge')).toBe(expectedChallenge);
			expect(parameters.get('prompt')).toBe(isRegistration ? 'create' : null);
			expect(authorizationUrl.href).not.toContain(verifier);
		}
	);
});
