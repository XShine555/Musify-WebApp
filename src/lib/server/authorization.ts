import * as oidc from 'openid-client';

interface AuthorizationOptions {
	redirectUri: string;
	scope: string;
	verifier: string;
	state: string;
	nonce: string;
	isRegistration: boolean;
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
