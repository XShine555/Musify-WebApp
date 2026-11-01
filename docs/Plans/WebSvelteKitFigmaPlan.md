# Plan for the new Musify web client with SvelteKit and Figma

## Current status - 2026-10-09

This section is the current delivery status. Earlier continuation notes below record historical checks and must not be read as the current list of unfinished screens.

The current [pending-work register](../PendingWork.md) records each missing capability, its reason, and the condition for delivery. Distinguish missing backend behavior from unimplemented frontend work, missing design, and real-service verification. Do not silently remove deferred items or mark mock validation as real integration.

| Area                                                               | Status                                         | Remaining work                                                                                     |
| ------------------------------------------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Independent foundation, Docker, architecture, tokens, shared shell | Implemented                                    | Final container and integration validation                                                         |
| OIDC and private BFF                                               | Implemented and tested with simulated services | Existing API/Zitadel configuration and real login, refresh, logout                                 |
| Persistent playback, listening progress, favorites state           | Implemented and tested with simulated services | Real gateway and AAC playback validation                                                           |
| Home                                                               | Partial and available                          | Unsupported featured designation/ranking and missing designed states                               |
| Search - AllSongs                                                  | Implemented                                    | Mixed-result Search and other supported categories after design inspection                         |
| Favorites                                                          | Partial and available                          | Album and favorite-added date require API support; independent light-source verification           |
| Library and playlists                                              | Library, creation and detail available         | Song addition design, deletion interaction and real-service validation                             |
| Catalog and personal area                                          | In progress                                    | Explore, Music / CreatedSongs, Albums and profile after their design/api audits                    |
| Upload                                                             | Implemented and tested with simulated services | Real API/storage/CORS validation and missing designed states                                       |
| Final validation and delivery                                      | Pending                                        | Supported responsive designs, accessibility, real-service browser tests and container verification |

### Library delivery and remaining playlist work

Playlist editing and removal are now available. The user authorized reuse of the creation form for metadata editing; removal uses the existing designed control and preserves playback. Song addition remains pending because no selection flow was found in the inspected Library, Music or CreatedSongs pages in either theme. The next independent phase is Music / CreatedSongs against verified existing endpoints; existing-song editing remains deferred. See the pending-work register for delivery gates and later catalog work.

The user confirmed the priority: new-song Upload first, then Library. Existing-track editing is deferred until its backend operation exists. Upload's local editor prepares a new song before creation and must not be treated as an existing-track update.

Upload is available at `/upload`: multiple files, local metadata/cover review, actual available genres, exact-size reservation, direct storage PUTs and creation confirmation. Unit tests, compiled-server permission/origin checks and an authenticated Chrome batch with simulated API/storage pass. Real services were unavailable on the configured local ports during verification; real storage CORS, signed headers, quotas and asynchronous processing remain unverified.

Library is available at `/library`, with complete personal listings, authoritative song counts, and enabled detail destinations at `/playlists/[id]`. Scoped full reads and screenshots cover Library, the creation modal, playlist header, songs table, and visibility variants in both themes. Creation supports name, description, private/public visibility, and an optional JPEG/PNG cover. Details support local song search and real playback. SideBar metadata refreshes after acknowledged saves. Illustrative layouts remain reviewable without API mutations.

Metadata editing is available through the user-authorized reuse of the inspected creation form. Song removal is integrated through the existing control, with ownership checks, refreshed totals, and read-only reconciliation after a lost confirmation. Deletion and song addition remain inactive; their additional interactions are pending. The current backend cannot clear an existing description, so that change is rejected explicitly. Card totals come from the track collection API, never from `coverTrackIds.length`.

The current playlist tests cover complete pagination, precise subject IDs, private credentials, ownership, validation, cover sequencing, transfer failure, illustrative guards, and uncertain confirmations. Compiled-server checks cover authentication, origin checks, creation, updating, and page serialization with simulated services. Chrome verifies Library/form geometry, theme variants, detail navigation, and local filtering. Real services remain unverified.

The generated API contract already includes listing playlists, listing a user's playlists, reading a playlist by ID, loading its paginated tracks, creating/updating/deleting playlists, adding/removing tracks, cover delivery, and requesting cover uploads. Their presence is contract evidence, not a claim that permissions, storage, or real services have been validated. The API specifically describes adding one of the user's own tracks; the UI must not broaden that permission.

The former Figwright connection blocker is resolved. Reads still report plugin 0.5.0 against server 0.6.0 as unverified, and motion inspection returns `METHOD_NOT_FOUND`. Missing Upload switch-on styling, expanded genre-picker styling, failure/retry states and mobile layouts remain design gaps; native controls and accessible diagnostics preserve the grounded interface without adding custom screens.

Implement only operations already supported by the API. Do not expand backend contracts or fabricate missing data. The user approved partial Favorites: complete `/likes` collection reads, local search, duration/count, playback, and removal through the existing toggle. Album and favorite-added date stay blank and pending. This supersedes the earlier Favorites contract blocker below. Independent light-source verification and real API/Zitadel/gateway validation remain pending.

## Confirmed scope

WebApp is the independent Musify browser client. This delivery prepared **the technical foundation**, without implementing the complete Figma Home yet.

WebApp owns its manifest, lockfile, environment, encrypted sessions, server, dependencies, and build. It integrates with Backend through the API contract and reuses the existing Zitadel OIDC application.

All documentation for this project must be written in English. [AGENTS.md](../../AGENTS.md) defines the architecture, responsibility boundaries, naming conventions, and formatting rules.

The latest [Figma audit](FigmaAudit.md) records the returned page inventory, foundations, design gaps, and read limitations.

## Replacement compatibility

WebApp uses the existing Zitadel OIDC application, issuer, client configuration, scopes, API audience, permissions, and Backend contracts. A new identity provider application is not required. Adjust registered callback and post-logout destinations only if the execution origin changes. Keep source code, dependencies, builds, and session cookies within WebApp.

## Design fidelity and missing designs

- Implement only pages, sections, components, visual states, and layouts supported by the Figma design. Do not invent additional pages or designs, including mobile layouts or empty/error screens without design evidence.
- Before implementing a screen, inspect its actual frame and relevant component variants. Route names below are mappings to verify, not authorization to invent screens.
- If a required design is missing, report the missing item and leave that visual implementation pending. Continue independent work supported by available designs; do not fill the gap with an improvised UI.
- Approved page exception: when login/register is missing, implement a basic page using native HTML without custom styles, branding, illustrations, or decorative layout. Delegate authentication and registration to the existing Zitadel flow; do not build a separate credential system.
- Approved scrollbar exception: Figma does not specify scrollbar styling, but the user explicitly requires thin scrollbars with a dark appearance for the dark theme and a white/light appearance for the light theme. This is implemented in `Src/lib/theme/scrollbars.css`, imported by AppShell, for all designed application scroll regions, including the independent queue. It preserves native scrolling with `scrollbar-width: thin`, theme-scoped colors, and a 6 px fallback for older WebKit implementations. Follow the selected application theme, and keep the basic unstyled authentication page outside this styling. This requirement must not be rejected as an invented design.
- Functional server endpoints, validation, and security checks do not require a visual design, but they must not introduce unsupported product screens.

## Technical foundation

- New official scaffold: SvelteKit 3, Svelte 5 with runes, TypeScript 6, Vite 8, Tailwind 4, and adapter-node.
- Development port 5174 and preview port 4174 to coexist with the other client.
- Private variables declared in `Src/env.ts` and independent configuration in `.env`.
- OIDC with discovery, authorization code, PKCE S256, state, nonce, callback, and refresh. POST logout with origin validation.
- Encrypted sessions in HttpOnly cookies with the `musify_web_app_` prefix and a dedicated secret; the layout returns only the user to the browser.
- An `openapi-fetch` client per request and a protected `GET /api/tracks` example.
- An independent copy of the generated schema, updatable directly from Musify.Api.
- tests for sessions, redirects, cookie isolation, and API client token separation.
- A dedicated Dockerfile and commands for installation, checks, build, and execution.
- Independent Docker Compose on localhost port 5174 and an optional replacement overlay for the existing deployment service.

The initial scaffold has been replaced by the user-approved partial Figma Home. The existing complete layout at port 5184 is now the application Home used for incremental development. Aligning configuration with the existing client and verifying real login remain pending. Unit tests do not replace that integration check.

## Recommended architecture

**SvelteKit with SSR and a lightweight Backend for Frontend in front of the .NET API.** New pages, actions, and endpoints keep sessions on the server and make authenticated requests to Musify.Api.

| Layer           | Responsibility                                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes          | Compose views, load SSR data, and represent search and pagination in the URL.                                                                               |
| New components  | Build the visual system from Figma with typed props and events.                                                                                             |
| State           | Runes for transient state, theme, and the future player; isolate personalized state per instance and user during SSR.                                       |
| Server services | Configuration, sessions, OIDC, a per-request API client, and error translation.                                                                             |
| .NET backend    | Retain business logic, permissions, catalog, and processing. Document unsupported capabilities; do not change API contracts during frontend implementation. |
| Future audio    | A persistent engine in the layout; tickets and HTTP Range through StreamingGateway.                                                                         |
| Deployment      | An independent Node build and container; the Docker context requires only `web-app/`.                                                                       |

Keep SSR enabled and deploy a server runtime because authentication routes, actions, and sessions require server execution. An additional database or business service is unnecessary for this foundation.

## Organization

The [architecture guide](../Architecture.md) is the detailed source of truth for responsibilities and component placement. Keep component directories flat, keep local types/helpers/styles together, and add files only when a concrete responsibility or reuse justifies them. Do not create empty feature folders or introduce repository/service/controller layers for ordinary page operations.

```text
WebApp/
  AGENTS.md
  CHAT.md
  package.json / package-lock.json
  vite.config.ts / vitest.config.ts
  .env.example / Dockerfile / README.md
  Docs/
    Architecture.md
    PendingWork.md
    README.md
    Plans/  # Local archive, excluded from version control
  Scripts/GenerateApi.mjs
  Scripts/Smoke.mjs
  Tests/
  Src/
    env.ts
    hooks.ts
    hooks.server.ts
    routes/
      (app)/
        Albums/
        Explore/
        Library/
        Liked/
        Music/
        Playlists/[id]/
        Search/
        Upload/
        User/[id]/songs/
      Api/
      Auth/
      Health/
    lib/
      Api/Schema.d.ts
      Assets/{Brand,Fonts,Icons}/
      Components/{Home,Layout,Music,Player,UI}/
      Data/
      Player/
      Playlists/
      Server/
      Theme/
      Types/
      Upload/
```

The interface is organized under `Src/lib/components/{ui,layout,music,player,home}/` and `Src/lib/{theme,player,data,assets}/`. These modules stay within this WebApp repository.

## Reviewed design and limitations

Figwright connected to **Musify - MusicWebApp**. The inventory contains 28 pages covering foundations, components, Home, tablet Home, Explore, Search, Search - AllSongs, Music, UploadSongs, Albums, Library, Favorites, UserProfile, and CreatedSongs, with light and dark variants.

The Home screenshot **11:112** (1920 × 2000) and full context for Hero 11:423, SideBar 11:441, TopBar 11:488, PlayerBar 11:537, and NowPlayingQueue 11:504 were reviewed. Verified details include DM Sans, accent `#419C7C`, a 240 px sidebar, a 96 px bottom bar, and a 285 px queue. These are frame measurements, not universal dimensions.

Other screens require detailed inspection during their implementation phase. The Figwright plugin version 0.5.0 is behind server version 0.6.0: some reads failed due to connection issues, and `get_motion_context` returned `METHOD_NOT_FOUND`. Motion inspection remains pending. The plugin did not return the file's `fileKey` or URL.

## Subsequent phases

### Current design foundation progress

The [architecture guide](../Architecture.md) defines a small structure with explicit ownership and file-extraction rules. All 115 returned Figma variables are prepared in `Src/lib/theme/tokens.css`, preserving aliases and separate light/dark scopes. Button and NavigationItem are implemented with scoped styles, typed native HTML attributes, and Figma-derived variants. DM Sans is self-hosted with its license, and four House state/theme SVGs were exported from Figma. Isolated Chrome verification checked measurements, colors, font loading, keyboard behavior, links, and form semantics. No product demo route was added; AppShell applies the theme to the authenticated partial Home, while basic authentication remains outside that scope. The remaining controls and reusable shell sections are now complete; the user prefers Iconify for standard icons, with local data imports and original brand assets; missing visual states and the outdated-plugin warning are recorded in the [audit](FigmaAudit.md).

### Sequence

After reconnecting Figwright on 2026-10-09, the Favorites frame `53:411` was inspected and its screenshot obtained. This revealed a data-contract gap before screen implementation: Figma includes Album and Added columns, while `/likes` returns `PaginatedResponse<TrackApplicationResponse>`. That DTO has neither a track-to-album reference nor the timestamp of the user's like. `TrackApplicationResponse.createdAt` is the track creation date, not its addition to favorites. The backend sorts by `TrackLike.CreatedAt` but does not serialize that timestamp. Existing album endpoints do not establish a canonical album for each liked track. Resolving this requires a supported favorites response with the actual like timestamp and defined album association, or an explicit partial-delivery decision leaving those fields unavailable. Do not substitute sample metadata, track creation dates, or “No album” for unknown real values. Favorite toggles and playback remain implemented; the Favorites screen is not complete. Real API and Zitadel were still unreachable at their default local addresses, and no local configuration was found.

Continuation check on 2026-10-09: progress required external prerequisites. Local runtime configuration was unavailable. The API at `http://127.0.0.1:5111` and Zitadel discovery at `http://127.0.0.1:8080/.well-known/openid-configuration` were unreachable; only the WebApp container was running and healthy. Figwright reported zero connected Figma sessions, so remaining screens could not be grounded. Resume real integration after the existing service addresses and OIDC configuration are available, and resume screen implementation after reconnecting Figwright to Musify - MusicWebApp. Do not provision a replacement identity application or invent designs to bypass these prerequisites.

The next verified screen is now implemented: Search - AllSongs, dark frame `55:3601` and light frame `141:8818`. TopBar submission navigates to `/search` within the existing application group, preserving native audio, queue, and theme. The authenticated service understands wrapped track results and 24-item pagination; scrolling appends later pages and selecting a result plays the loaded queue. Development uses the exact 24 source songs without API operations. Mixed-result Search, other category tabs, Explore, Favorites, and playlist management remain pending. Verification passed 53 unit tests, type/format checks, compiled-server smoke tests, source-sized Chrome checks in both themes, and authenticated simulated-API browser checks with local HTTP Range audio. Real API/gateway/Zitadel validation remains a separate prerequisite for normal use. Next work is the next verified destination and real-service setup/validation when its configuration is available.

Home action integration now includes synchronized current-track favorite toggles and playback of personal playlists with complete pagination. Server handlers enforce authentication, private responses, Origin checks for mutations, and UUID validation. Browser coordination prevents duplicate toggles and stale playlist selections; ambiguous mutation responses are reconciled through a read rather than retried. These actions are implemented in the existing Home at port 5184; illustrative data remains visible without a session and cannot submit API operations. Playlist management/detail navigation and the Favorites screen remain pending. The next phase is to inspect the next Figma screen and implement its navigation and data contract, continuing on the same application. Real API, gateway, and Zitadel verification still requires the existing services.

Playback foundation is implemented: an instance-owned native audio controller coordinates the queue and media controls, while a separate tracker reports cumulative listening progress without counting seeks. Authenticated BFF endpoints issue stream tickets and forward validated listening progress with private caching and origin checks. The backend serves AAC files with HTTP range support; the historical `manifestUrl` field does not require HLS. Stale selections are cancelled and ignored, repeat obtains a fresh ticket/listen, and disposal releases media resources. Partial product mounting is complete; real gateway/OIDC verification remains pending. Artwork delivery, Home composition, and playback binding are implemented. The next integration work is verified navigation and pending actions; missing visual states remain subject to the design policy.

Home and queue scrollbar refinement: the user explicitly requested hiding both visual scrollbars while keeping their independent scroll behavior. This overrides the visible thin-scrollbar preference for Home and NowPlayingQueue; other scroll regions retain their theme-aware thin scrollbars.

Home section preparation is complete: HomeHero (including weekly statistics), RecentSongs, CollectionShelf (mixes and personal playlists), and FeaturedPlaylist are implemented from full desktop/tablet context and checked against dark/light sources. The request-specific Home service uses the existing history, statistics, mixes, and user-playlist contracts; pure adapters keep DTO conversion outside components. Browser fixtures checked source measurements, SSR, keyboard activation, callbacks, and local Iconify rendering. Earlier isolated verification harnesses were removed; the user-approved illustrative data is now isolated in the same application Home development mode.

The complete Home phase is **not finished**, but the root now mounts the user-approved partial authenticated Home with API data, private artwork, persistent playback binding, favorite toggles, and personal-playlist playback. Pending destinations and actions remain visible but inactive; the same development Home retains its illustrative featured playlist and sample music until the corresponding data integrations exist. Next work is verified navigation, playlist management, the Favorites screen, and missing visual states. Real API/OIDC validation still requires the existing services and configuration. Figma's featured designation, per-playlist play ranking, and full-duration metadata have no matching endpoint in the available snapshot. The prepared featured component accepts truthful props; do not choose a random playlist, describe globally ranked tracks as playlist-specific ranking, or present a partial duration as a total. Missing loading, empty, error, mobile, and motion designs remain pending; no substitutes are authorized.

The shared-control portion of phase 3 is complete: Button, NavigationItem, IconButton, SearchField, Avatar, and RangeSlider are implemented from inspected dark/light sources. Search value binding, range keyboard/pointer behavior, native action semantics, font loading, and original assets were verified in Chrome. AppShell, SideBar, TopBar, PlayerBar, and NowPlayingQueue now have explicit contracts and have been verified in desktop/tablet dark/light browser fixtures. The partial Home is now mounted with real route/data integration; source-sample data is confined to the explicit development fixture mode of this same route. Search execution and playback behavior belong to their owning routes/controllers, not to these controls. Motion and missing visual states remain explicitly pending.

1. **Replacement integration.** Reuse the existing OIDC configuration and API contracts. Verify login, session refresh, logout, and authenticated requests; regenerate OpenAPI from the running backend when available. Record integration limitations explicitly.
2. **Figma audit.** Resolve plugin compatibility, inspect frames and variants, and create a matrix of routes, data, states, components, and assets. Query large trees by section. Report missing designs without creating replacements.
3. **New tokens and components.** Extract colors, typography, spacing, radii, and icons from verified Figma sources. Translate auto-layout into flex and grid. Prefer Iconify with locally imported icon data for standard interface icons; preserve custom brand assets as original exports. Record library shape differences. Catalog artwork will be dynamic.
4. **Global layout.** Implement the designed SideBar, TopBar, scrollable content, queue, and persistent player, using verified theme variants.
5. **Complete Home.** Implement verified Hero, statistics, history, featured playlist, mixes, and playlists with real data. Use designed loading, empty, and error variants where available; report missing variants.
6. **Catalog and personal area.** Implement only verified Search, Explore, albums, library, favorites, playlists, and profile screens.
7. **Upload.** Implement the designed upload screen and existing protocol: server reservation → direct browser PUT to storage → confirmation; verify CORS, expiration, limits, and processing.
8. **Validation and delivery.** Screenshots, accessibility, responsive behavior supported by the design, browser tests, performance, and a container smoke test.

Home will be the first designed interface delivery. Figma's fixed accent will be the reference. Tablet behavior derives from its frame. No mobile page appeared in the inventory: report that gap and leave a custom mobile layout pending rather than inventing one.

## Proposed routes

Music / CreatedSongs continuation: `/music` now lists the authenticated user's owned uploads with search, processing filters, Upload navigation and completed-only playback. `/user/[id]/songs` uses the actual creator and completed owned songs, reusing the inspected grid cards. Source contexts and browser checks cover both themes. Existing-track editing remains blocked by the backend; deletion interaction, profile navigation, the Processing badge and expanded filter styling remain pending in `PendingWork.md`. The next independent screen phase is Explore, preceded by its scoped Figma and API audit. Real-service validation remains open.

| Design                     | Proposed route                                  |
| -------------------------- | ----------------------------------------------- |
| Home / Home - Tablet       | `/`                                             |
| Explore                    | `/explore`                                      |
| Search / Search - AllSongs | `/search`, with filters in query parameters     |
| Music / CreatedSongs       | `/music`, `/user/[id]/songs`                    |
| Albums                     | `/albums` and `/albums/[id]`                    |
| Library and playlists      | `/library`, `/playlists`, and `/playlists/[id]` |
| Favorites                  | `/liked`                                        |
| UploadSongs                | `/upload`                                       |
| UserProfile                | `/user/[id]`                                    |

These routes, beyond the technical foundation already created, are proposals for subsequent phases.

## Validation criteria

### Current integration status

- The existing deployment registers the Web OIDC client with client-secret Basic authentication, authorization code, and refresh-token grants. The replacement uses that client authentication and preserves registration through `mode=register` / `prompt=create`.
- No local runtime environment file was available during the 2026-10-09 check. The API and Zitadel did not respond at the default local addresses, and Docker initially had no running containers.
- Real login, token refresh, logout, and OpenAPI regeneration remain pending service availability and existing client configuration. Do not describe mock tests as real integration validation.
- The compiled client requires an HTTPS OIDC issuer. Local HTTP OIDC remains available in the development server. The replacement overlay preserves the existing service origin and network without provisioning another identity system.
- Docker image installation and production compilation succeeded after repairing Linux optional dependency entries in the lockfile. The independent client container was started on localhost port 5174; backend and identity services remain separate prerequisites.
- Container health is healthy; `/health` and `/auth` returned 200, and `/api/tracks` returned 401 without a session. Type checks, formatting, 14 unit tests, and the compiled-server smoke test passed.
- The app browser automation launcher failed on a BitLocker-locked drive. Isolated Button/NavigationItem verification subsequently succeeded using the bundled Playwright runtime and installed headless Chrome. Full-page and real authentication browser validation remain pending.

### Checks

Run `npm run check`, `npm run lint`, `npm test`, and `npm run build`. Future browser tests will cover real login and logout, search, navigation while retaining audio playback, favorites, playlists, and uploads.

Compare screenshots per screen and theme with controlled fonts and data. Validate keyboard interaction, focus, contrast, sliders, zoom, `prefers-reduced-motion`, and overflow. Widths of 390, 768, 1280, and 1920 px are additional test viewports, not imposed breakpoints.

## References

- Project setup: [README.md](../../README.md).
- Coding and documentation conventions: [AGENTS.md](../../AGENTS.md).
- API contract: `Src/lib/api/schema.d.ts` is the generated contract consumed by WebApp.
- Design: Musify - MusicWebApp, using the nodes listed above.
- [Svelte generator](https://svelte.dev/Docs/cli/sv-create), [private environment variables](https://svelte.dev/Docs/kit/environment-variables), [adapter-node](https://svelte.dev/Docs/kit/adapter-node), and [openid-client](https://github.com/panva/openid-client).

## Latest delivery status - discovery continuation

Explore, owned Albums, CreateAlbum, UserProfile and mixed Search are now connected to implemented backend operations and inspected dark/light sections. CreatedSongs profile navigation is complete. All source preview sections remain available at port 5184; authenticated data never falls back to illustrations. No album detail/edit/delete or missing search-category screen has been invented. Album creation uses exact-size cover reservation, direct browser transfer, explicit confirmation and sequential owned completed-song additions. Partial/uncertain results lock creation instead of retrying it. Public discovery/profile reads filter private playlists before display and count requests.

The next delivery gate is real API/Zitadel/storage validation. The current blocker is service availability/configuration, not the Figma connection. Default API port 5111 and Zitadel discovery port 8080 remain unreachable. Missing backend metadata, unsupported genres, absent interaction designs and category/detail pages are enumerated in [PendingWork.md](../PendingWork.md). That register is the current source of truth; earlier phase descriptions above are historical. The complete plan is not declared finished while those gates remain open.

Final checks for this continuation: Svelte check reports zero errors and warnings, formatting passes, all 98 unit tests pass, both compiled-server smoke suites pass, and authenticated Chrome verifies album creation/direct storage and profile navigation/follow in both themes with simulated services. Docker Compose rebuilt the production image and refreshed the independent frontend at localhost:5174. Its health is healthy; health/auth return 200 and unauthenticated track access returns 401. The complete development layout remains at port 5184. No real-service gate is closed by these simulated checks.

## Connected Docker continuation

The shared infrastructure and Musify API/worker/gateway are now running. The replacement client uses the existing registered origin at localhost:3000; the disconnected standalone frontend at port 5174 was stopped. Local API configuration, OIDC discovery, frontend/gateway health and the real Login V2 username page pass. Existing credentials, database, bucket, virtual host and OIDC client are retained, with a dedicated client session key. Explicit local HTTP support and restricted external login/logout redirects fix the compiled-client connection failures. Smoke coverage verifies these behaviors while HTTPS remains the default.

The restricted Cloudflare development tunnel is active, serving the native access page and rejecting anonymous BFF access and identity-console routes. The user explicitly authorized administrative configuration. The existing Musify Web callback and Login V2 base URI now use the public HTTPS origin, and the existing identity instance is configured through a development overlay retaining its database, master key, users and clients. Remote login/registration, Secure/HttpOnly OIDC flow cookies, real client-secret introspection and signed storage HEAD checks pass. `Deploy/Scripts/SyncRemoteDevelopment.ps1` reproduces synchronization without changing credentials. See `Deploy/Docs/ConnectedDevelopment.md` for commands and evidence. Full authenticated real-service and upload/processing validation remain pending; initial service-unavailability notes above are historical.
