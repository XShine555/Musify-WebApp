# Authentication (Zitadel)

The app reuses the existing Web OIDC application in the Musify project: issuer, client id, client authentication, scopes, API audience and permissions stay compatible, and no new Zitadel application is needed.

## Configuration

- `ZITADEL_ISSUER`, `ZITADEL_CLIENT_ID`, and `ZITADEL_CLIENT_SECRET` for a confidential client (a public client uses `none` authentication).
- Default scope: `openid profile email offline_access`. Refresh needs Zitadel to issue refresh tokens; without them the session ends when refresh becomes necessary.
- `SESSION_SECRET`: at least 32 random characters, never committed. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
- HTTP issuers are allowed only in development. Production requires HTTPS.
- Register the callback and post-logout destinations for each origin. Development: `http://localhost:5174/auth/callback` and `http://localhost:5174/`.

## Flow

`/auth` to `/auth/login` to Zitadel to `/auth/callback`. Registration uses `/auth/login?mode=register` with `prompt=create`. The login page is basic native HTML, as approved. Logout is a same-origin `POST /auth/logout` from an HTML form.

## Sessions

- Tokens live encrypted in HttpOnly cookies named `musify_web_app_*`, which do not overwrite the previous client's `mf_*` cookies.
- `hooks.server.ts` restores or refreshes the session and fills `locals.user` and `locals.accessToken`; the layout returns only the user.
- Never return tokens from `load`, store them in `localStorage`, or import them into components.
