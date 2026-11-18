# Musify · new web client

Independent application created with the official Svelte scaffold. This repository owns the WebApp source, rules, dependencies, and release artifact. The legacy `web-player` is only a protocol reference; this project does not import its files, dependencies, or styles.

## Scope

Independent SvelteKit 3 application using Svelte 5, TypeScript 6, Vite 8, Tailwind 4, and adapter-node. Includes Zitadel OIDC, encrypted sessions, typed API integration, private artwork delivery, a native audio controller, tests, and Docker configuration. The product root now mounts the user-approved partial Home with real API data and playback. Unauthenticated visitors are redirected to the basic authentication page.

All project documentation, code comments, test descriptions, and developer-facing diagnostics must be in English. See [AGENTS.md](AGENTS.md) for architecture, naming, and formatting conventions.

Implement only pages and designs present in Figma. Report missing designs and leave them pending. The user-approved exceptions are a basic login/register page without custom styles and thin, theme-aware scrollbars (dark in the dark theme, white/light in the light theme). Shared scrollbar styling is implemented in `src/lib/theme/scrollbars.css` and applies to the designed application, including the independent queue. See the [Figma audit](docs/figma-audit.md) for the current inventory and evidence limitations.

## Getting started

### Upload songs

The new-song workflow is available at `/upload` (development: `http://127.0.0.1:5184/upload`). Select multiple MP3, M4A, AAC, WAV, FLAC, OGG, OPUS, WMA or AIFF files, edit their local title/cover/genres/explicit flag, and upload the ready batch. Editing here prepares new files; editing existing songs remains deferred until the backend supports it. Back to Music stays inactive until its destination is implemented.

With an authenticated session, genres and reservations come from the existing API, files transfer directly to storage, and creation is confirmed afterward. Uploaded indicates creation, not completed processing. Quotas remain server-controlled. Failures stop the batch without automatic confirmation retries. Without a session, explicit development fixture mode permits layout/file review and disables real uploads.

Unit tests, compiled-server authorization/origin checks and Chrome uploads against simulated API/storage services pass. Real Zitadel/API/storage validation remains pending: the configured local API and identity-provider ports were not listening during verification. Confirm storage CORS and signed headers with the actual deployment before treating this as verified end-to-end integration. Library follows Upload; its dark/light gallery and create-playlist modal have now been inspected in Figma.

### Development Home

Music is available at `/music`, including owned uploads, local search, processing filters and playback of completed songs. Upload navigation preserves the theme. CreatedSongs is available directly at `/user/[id]/songs`, with the actual creator's completed owned songs and the existing song cards; profile navigation remains pending. In development fixture mode both views retain inspected Figma examples with audio and mutations disabled. See [PendingWork.md](docs/PendingWork.md) for editing, deletion and missing design variants.

Run `npm run preview:layout` and continue working at `http://127.0.0.1:5184/#home`. This now starts the **SvelteKit application itself**, using the same Home route, persistent layout, components, and playback integration as the product. There is no separate standalone preview page to complete. `?theme=light` selects the light theme. Home and queue retain independent scrolling with hidden scrollbars.

The launcher enables `HOME_LAYOUT_PREVIEW=true` in development. Without a session, server-side fixture data preserves the complete user-approved layout, including the featured playlist, statistics, current track, and queue. Sample selection, previous/next, seek display, volume, mute, and queue visibility can be reviewed locally. Sample audio playback and unavailable operations remain disabled; sample IDs never request stream tickets or listening reports.

With a valid session, the same page loads real Home data and connects recent songs, mixes, and personal playlist cards to the existing streaming API. Both current-track hearts share the real favorite state. Playlist playback loads all pages; favorite mutations use the API-returned state and do not automatically retry an ambiguous toggle. The illustrative featured section remains visible in this development workflow until its API contract exists, with its playback actions disabled. Other incomplete destinations/actions remain visible but inactive. Authentication callbacks must match this development origin and be registered on the existing Zitadel application; for this launcher use `http://127.0.0.1:5184/auth/callback` and `http://127.0.0.1:5184/` as the corresponding configured destinations.

The flag is ignored in production. Compiled/container builds continue to require an authenticated session and never use fixture data as a fallback for failed API requests. Fixtures are isolated in `src/lib/server/home-layout-fixture.ts`; all UI changes go into the actual route/components. Real API, AAC gateway, and Zitadel validation still requires their configuration and availability. Stop the development server with Ctrl+C.

### Application setup

Requires Node.js 24 and npm.

```sh
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env`. Development runs at `http://localhost:5174` with a strict port; preview uses port 4174. The foundation starts without credentials, and `/auth` reports missing Zitadel configuration. Reuse the existing OIDC client configuration through your local environment; keep credentials out of version control and generate a dedicated session encryption secret.

```sh
npm run check
npm run lint
npm test
npm run test:smoke
npm run build
npm start
```

`npm start` runs the Node build and loads `.env` if it exists. SvelteKit 3 uses `paths.origin`: this project reads `APP_ORIGIN` **at build time** to set the canonical origin. To test the build over local HTTP, set `APP_ORIGIN=http://localhost:3000` before `npm run build`. Use the public HTTPS origin in production.

Alternatively, behind a trusted proxy, leave `APP_ORIGIN` unset and configure `PROTOCOL_HEADER=x-forwarded-proto` and `HOST_HEADER=x-forwarded-host`; the proxy must overwrite these headers. `/health` checks application startup, not external service health. The previous adapter's `ORIGIN` variable no longer configures this version.

`npm run test:smoke` builds in test mode without a fixed canonical origin and checks the server against a simulated API. It does not connect to a real Zitadel instance. Afterwards, run `npm run build` to generate the production artifact with the chosen origin.

## Zitadel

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

## API

Configure `API_BASE_URL`, normally `http://localhost:5111`. Example server `load`:

```ts
import type { PageServerLoad } from '#route-types/(app)';

import { createApiClient, requireUser, unwrapApiResponse } from '#lib/server/api';

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	requireUser(locals, url);

	const apiClient = createApiClient({ fetch, accessToken: locals.accessToken });
	const trackResponse = await apiClient.GET('/tracks', {
		params: { query: { pageNumber: 1, pageSize: 24 } }
	});

	return { tracks: unwrapApiResponse(trackResponse) };
};
```

`GET /api/tracks?q=indie&page=1` is a protected example: it returns 401 without a session, calls the API with the server-held token, and marks the response private and non-cacheable. The API client is created per request to avoid sharing headers between users.

`src/lib/api/schema.d.ts` is a standalone copy of the existing generated contract. Update it from the backend running in Development mode:

```sh
npm run gen:api
```

The script reads `API_BASE_URL` and requests `/openapi/v1.json`. OpenAPI TypeScript 7 requires TypeScript 5; it runs through `npm exec` with its own TypeScript 5.9.3 while the application keeps TypeScript 6. Peer dependencies are not forced. The first regeneration requires npm access and a running API.

## Structure

See the [architecture guide](docs/architecture.md) for component locations, responsibility boundaries, data flow, state ownership, and rules for keeping the file structure small.

- `AGENTS.md`: English-only documentation policy and code conventions.
- `src/env.ts`: private SvelteKit 3 environment variables.
- `src/lib/server/`: configuration, OIDC, sessions, redirects, and API access.
- `src/lib/api/`: independent generated schema.
- `src/lib/types/`: shared types without server logic.
- `src/lib/components/`: presentation controls and verified layout/Home sections.
- `src/lib/player/`: native audio, cumulative listening progress, and the per-layout Svelte bridge.
- `src/lib/theme/tokens.css`: Figma variables with separate dark/light scopes applied by AppShell.
- `src/routes/(app)/`: authenticated persistent layout and partial Home composition.
- `src/routes/auth/`: authentication page and OIDC endpoints.
- `tests/`: sessions, redirects, and cookie and token isolation.

The `#lib/server/*`, `#lib/data/*`, and `#lib/types/*` imports resolve explicitly to TypeScript files. There are no workspaces, links, or imports into `../web-player`. Future components and tokens will be built from Musify - MusicWebApp in Figma.

## Docker

For an independent local container, run from this directory:

```sh
docker compose up -d --build
docker compose ps
```

The application is exposed at `http://localhost:5174`, has a `/health` health check, and can start without an `.env` file. It uses `http://host.docker.internal:5111` for an API running on the host unless `API_BASE_URL` is set. Inside Docker, use an API address reachable from the container rather than host `localhost`.

To stop this independent container:

```sh
docker compose down
```

The standalone `Deploy` repository consumes the published WebApp image through `WEB_APP_IMAGE`. It supplies the OIDC settings, API address, trusted proxy headers, and a dedicated `WEB_APP_SESSION_SECRET`. Deploy keeps the container name `musify-web-player` until the shared edge configuration is renamed.

For local connected development, use the `compose.connected-dev.yml` and `CONNECTED-DEVELOPMENT.md` files in the sibling Deploy repository. The local build override can build WebApp from its independent checkout.

The standalone WebApp image needs neither secrets nor files from the old `web-player`. A Deploy release uses the same image in every environment, with its public host and protocol supplied by the trusted edge. The issuer must use HTTPS in production and be reachable from both the container and browser. `localhost` inside Docker identifies the container: adapt `API_BASE_URL` to the external services' network.

## Remaining work

See [pending work and delivery gates](docs/PendingWork.md) for the current list of missing capabilities, backend limitations, design gaps, and integration checks. Playlist editing and song removal are available; the next independent phase is Music / CreatedSongs. Keep this register updated as capabilities are implemented or blocked.

Song search is available from the top search field: enter a title and press Enter. The `/search` route implements Figma's Search - AllSongs screen, loads more results while scrolling, and plays the loaded results through the persistent player. Moving between Home and Search preserves audio and queue state. At port 5184 without a session, it filters the 24 source sample songs for layout review and never requests sample audio. With configured services and a valid session, it uses real catalog data. All now presents the inspected mixed-results screen; Songs provides the full paginated list. Albums, Playlists and Users category screens remain inactive until their designs are supplied.

The partial Home, private artwork delivery, persistent playback binding, synchronized favorite toggles, and complete personal-playlist playback are implemented. The authenticated BFF endpoints keep OIDC tokens server-side. See [playback ownership and protocol](docs/architecture.md#playback-ownership-and-protocol) for lifecycle responsibilities. Complete navigation, playlist management, unsupported Favorites metadata, missing visual states, and real gateway verification remain pending; the development Home preserves illustrative sections until their real integrations are available.

Align local configuration with the existing Zitadel client and test real login, refresh, and logout; regenerate OpenAPI from the API; complete verified screens and pending actions; add reproducible browser integration tests. Unit tests and the build do not validate OIDC against a real service. Implement only designs present in Figma and report missing designs without creating substitutes. The user-approved exceptions include the basic unstyled authentication page, theme-aware scrollbars with the later Home/queue hiding override, and visible inactive controls for the partial Home.

Favorites is available at `/liked` with existing API collection reads, local search, playback, and removal. Album and Added stay blank until the API supports them. Development previews retain illustrative content; real authentication and gateway verification remain pending.

Library is available at `/library`, including complete personal listings, actual song counts, playlist detail navigation, local song filtering, playback, and creation with optional JPEG/PNG covers. The SideBar lists the user's playlists after Library and Favorites, with cover art when available, and links to `/playlists/[id]`. Try the existing layout preview at `http://127.0.0.1:5184/library`; illustrative data cannot trigger API mutations.

Playlist metadata editing uses the user-authorized creation layout with prefilled values. Song removal uses the existing playlist table control and preserves current audio. Playlist deletion uses the inspected Library confirmation modal and returns to the library after success. These mutations require ownership; illustrative mode cannot save or remove playlists or songs. Adding playlist songs remains inactive because no addition flow was found in the inspected designs. Clearing an existing description is unsupported by the current backend and is explicitly rejected. See [Library architecture](docs/architecture.md#library-and-playlist-management) for responsibility and permission boundaries.

## Discovery continuation

For the client connected to the existing local API/Zitadel stack in Docker, use the `CONNECTED-DEVELOPMENT.md` guide in the Deploy repository. Port 3000 serves the connected client locally, while remote mode authenticates on the synchronized public HTTPS origin. Existing local callbacks remain registered; port 5184 remains the illustrative development preview. The guide includes the script for synchronizing a new tunnel hostname.

Explore is available at `/explore`, owned Albums at `/albums`, new-album creation at `/albums/create`, and public profiles at `/user/[id]`. The existing development preview at port 5184 keeps the complete source layouts. A real session loads API data instead of fixtures. Profile/CreatedSongs navigation and follow/unfollow are connected. New albums require a JPEG/PNG cover and may include completed owned uploads; draft Add/Remove controls prepare the selection before creation. Unknown or partial creation results lock the form to prevent duplicates.

Mixed Search reads supported song, album and user queries and filters public playlists locally across the bounded collection. No real top-result ranking or absent role/count/artist metadata is fabricated. Album detail/edit/delete flows and the other search category screens need designs. See [PendingWork.md](docs/PendingWork.md) for the complete remaining work. Run `npm run test:discovery` for compiled-server checks; real API/Zitadel/storage validation remains separate.

Existing songs can be edited from the pencil in Music. The editor updates title, JPEG/PNG cover, and genres through the owner-authorized update endpoint. Cover replacement uses an upload intent and asynchronous image processing. Fixture mode permits local form inspection and disables persistence. Real deployed API/storage verification remains pending.

## Verification

Run `bash scripts/verify.sh` from the repository root before finishing a change. Gitea Actions runs the same script on every push to `master` and on pull requests (`.gitea/workflows/ci.yml`; the Standards sync check needs the `MUSIFY_IC_STANDARDS_TOKEN` secret). See `AGENTS.md` for the list of steps.
