# Authentication (Zitadel)

The app reuses the existing Web OIDC application in the Musify project: issuer, client id, client authentication, scopes, API audience and permissions stay compatible, and no new Zitadel application is needed.

## Configuration

- `ZITADEL_ISSUER`, `ZITADEL_CLIENT_ID`, and `ZITADEL_CLIENT_SECRET` for a confidential client (a public client uses `none` authentication).
- Default scope: `openid profile email offline_access`. Refresh needs Zitadel to issue refresh tokens; without them the session ends when refresh becomes necessary.
- `SESSION_SECRET`: at least 32 random characters, never committed. A shorter value stops the server at startup. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
- HTTP issuers are allowed only in development. Production requires HTTPS.
- Register the callback and post-logout destinations for each origin. Development: `http://localhost:5174/auth/callback` and `http://localhost:5174/`.

## Flow

`/auth` to `/auth/login` to Zitadel to `/auth/callback`. The login page is basic native HTML, as approved. Logout is a same-origin `POST /auth/logout` from an HTML form.

## Sessions

- Tokens live encrypted in HttpOnly cookies named `musify_web_app_*`, which do not overwrite the previous client's `mf_*` cookies.
- `hooks.server.ts` restores or refreshes the session and fills `locals.user` and `locals.accessToken`; the layout returns only the user.
- Zitadel accepts each refresh token once. The result of a refresh is reused for 60 seconds in this process, so requests that left with the previous cookie do not end the session.
- Only an `invalid_grant` answer ends the session. While the provider is unreachable the access token is used until it expires, and after that requests go without a session but keep the cookie.
- Never return tokens from `load`, store them in `localStorage`, or import them into components.

`src/env.ts` validates the settings when the server starts: URLs must be HTTP or HTTPS without credentials, `DEMO` and `AUTH_ALLOW_INSECURE_HTTP` must be `true` or `false`, and an empty value counts as unset. An invalid value stops the server with an `env_invalid` error naming the variable; unset values keep OIDC unconfigured, as before.
