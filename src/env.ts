import { defineEnvVars } from '@sveltejs/kit/env';

const MIN_SESSION_SECRET_LENGTH_CHARACTERS = 32;
const HTTP_PROTOCOLS = new Set(['http:', 'https:']);

// An empty value counts as unset, so compose files and smoke tests can blank a variable.
function readOptionalText(value: string | undefined): string | undefined {
	return value === undefined || value === '' ? undefined : value;
}

function readHttpUrl(name: string) {
	return (value: string | undefined): string | undefined => {
		const text = readOptionalText(value);
		if (text === undefined) {
			return undefined;
		}

		let url: URL;
		try {
			url = new URL(text);
		} catch {
			throw new Error(`${name} must be an absolute HTTP or HTTPS URL.`);
		}

		if (!HTTP_PROTOCOLS.has(url.protocol) || url.username || url.password) {
			throw new Error(`${name} must be an HTTP or HTTPS URL without credentials.`);
		}

		return url.href;
	};
}

function readBoolean(name: string) {
	return (value: string | undefined): boolean => {
		const text = readOptionalText(value);
		if (text === undefined || text === 'false') {
			return false;
		}

		if (text === 'true') {
			return true;
		}

		throw new Error(`${name} must be "true" or "false".`);
	};
}

function readSessionSecret(value: string | undefined): string | undefined {
	const text = readOptionalText(value);
	if (text !== undefined && text.length < MIN_SESSION_SECRET_LENGTH_CHARACTERS) {
		throw new Error(
			`SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH_CHARACTERS} characters.`
		);
	}

	return text;
}

export const variables = defineEnvVars({
	DEMO: { schema: readBoolean('DEMO') },
	API_BASE_URL: { schema: readHttpUrl('API_BASE_URL') },
	ZITADEL_ISSUER: { schema: readHttpUrl('ZITADEL_ISSUER') },
	ZITADEL_CLIENT_ID: { schema: readOptionalText },
	ZITADEL_CLIENT_SECRET: { schema: readOptionalText },
	AUTH_REDIRECT_URI: { schema: readHttpUrl('AUTH_REDIRECT_URI') },
	AUTH_POST_LOGOUT_URI: { schema: readHttpUrl('AUTH_POST_LOGOUT_URI') },
	AUTH_ALLOW_INSECURE_HTTP: { schema: readBoolean('AUTH_ALLOW_INSECURE_HTTP') },
	OIDC_SCOPE: { schema: readOptionalText },
	SESSION_SECRET: { schema: readSessionSecret }
});
