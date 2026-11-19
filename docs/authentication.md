# Authentication (Zitadel)

This application replaces `web-player` and reuses **the existing Web OIDC application** in the Musify project in Zitadel: issuer, client ID, client authentication, scopes, API audience, and permissions stay compatible. No new Zitadel application is required. The source code and session cookies remain independent.

Development destinations when running alongside the previous client on port 5174 (register these on the existing application if they are not already allowed):

- Callback: `http://localhost:5174/auth/callback`.
- Post logout: `http://localhost:5174/`.

Set `ZITADEL_ISSUER`, `ZITADEL_CLIENT_ID`, and, for a confidential client, `ZITADEL_CLIENT_SECRET`. A public client uses `none` authentication. The default scope is `openid profile email offline_access`. Refresh requires Zitadel to issue refresh tokens; without them, the session ends when refresh becomes necessary.

Generate a dedicated `SESSION_SECRET` with at least 32 random characters:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Do not commit the secret. HTTP issuers are allowed only in development; production requires HTTPS. The callback must belong to this client's origin. When deploying, replace the callback and post-logout destinations with the registered production destinations.

Flow: `/auth` → `/auth/login` → Zitadel → `/auth/callback`. Registration uses `/auth/login?mode=register` and the same existing Zitadel flow with `prompt=create`. The local login/register page uses native HTML without custom styles, as explicitly approved for a missing Figma design. Logout uses a same-origin `POST /auth/logout` through an HTML form:

```html
<form method="POST" action="/auth/logout">
	<button type="submit">Sign out</button>
</form>
```

The `musify_web_app_*` cookies do not overwrite the previous client's `mf_*` cookies. `hooks.server.ts` restores or refreshes the session and populates `locals.user` and `locals.accessToken`; the layout returns only the user. Do not return tokens from `load`, store them in `localStorage`, or import them into components. Tokens are encrypted in HttpOnly cookies.
