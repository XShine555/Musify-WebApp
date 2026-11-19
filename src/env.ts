import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	HOME_LAYOUT_PREVIEW: { schema: (value: string | undefined) => value },
	API_BASE_URL: { schema: (value: string | undefined) => value },
	ZITADEL_ISSUER: { schema: (value: string | undefined) => value },
	ZITADEL_CLIENT_ID: { schema: (value: string | undefined) => value },
	ZITADEL_CLIENT_SECRET: { schema: (value: string | undefined) => value },
	AUTH_REDIRECT_URI: { schema: (value: string | undefined) => value },
	AUTH_POST_LOGOUT_URI: { schema: (value: string | undefined) => value },
	AUTH_ALLOW_INSECURE_HTTP: { schema: (value: string | undefined) => value },
	OIDC_SCOPE: { schema: (value: string | undefined) => value },
	SESSION_SECRET: { schema: (value: string | undefined) => value }
});
