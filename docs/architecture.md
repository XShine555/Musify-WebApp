# Architecture

Rules are in [AGENTS.md](../AGENTS.md). This document explains the boundaries behind them.

## Choice

SvelteKit SSR with a lightweight backend for frontend (BFF) in front of Musify.Api. The .NET backend owns business rules, permissions, persistence and streaming authorization. SvelteKit owns navigation, page composition, server-held authentication and the translation between browser requests and backend contracts.

Use functions and focused modules. No generic repository layer, dependency-injection container, base service class or domain/application/infrastructure trees. Add an abstraction only for a concrete responsibility, reuse or external boundary.

The app reuses the existing Zitadel application and API contracts. Its source, dependencies, generated schema, build and cookie namespace (`musify_web_app_*`) are independent of the previous client.

## Responsibilities

| Location                               | Owns                                                                            | Must not own                                            |
| -------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Pages and layouts                      | Composition and page-specific interaction                                       | OIDC internals, API credentials, backend business rules |
| `+page.server.ts`, `+layout.server.ts` | Authorization, request-specific loading, safe serializable output               | Markup, global user state, serialized tokens            |
| Actions and `+server.ts`               | Validate browser input, enforce permissions, call services, map results to HTTP | Reusable presentation logic                             |
| `components/`                          | Display typed input and report interactions                                     | Configuration, session cookies, `server/` imports       |
| `server/`                              | Private config, OIDC, encrypted sessions, API integration, protocol errors      | Presentation or shared mutable user state               |
| `data/`                                | Pure domain transformations                                                     | Network calls, cookies, DOM, permissions                |
| `theme/`                               | Figma-derived tokens and theme selection                                        | Unrelated component styles or audio state               |
| `player/`                              | Playback state and browser audio lifecycle                                      | OIDC credentials or music markup                        |
| `types/`                               | Small contracts shared across modules                                           | A file per local type, or copies of generated API types |

- A small operation stays in its route. Extract protocol handling, reused transformations or complex orchestration.
- `hooks.server.ts` restores the session and fills `locals`; it coordinates the `server/` modules and does not contain their implementation.
- Do not split `server/` modules into directories or one file per function.

## Components

- One flat directory per responsibility (the list is in AGENTS.md), one Svelte file per component.
- Keep a small single-use fragment inline. Extract for a distinct visual responsibility, substantial interaction logic or real reuse.
- Reuse catalog components across Home, search and library instead of copying rows or cards.
- A component is a file, not a directory. Prop types, short helpers and constants stay inside it unless another module needs them.
- Typed props and callbacks: the component reports an action and its owner decides what to do.
- No wrapper that only forwards props. No barrel exports.
- A page composes sections, a section composes controls. A control never imports a page or section.

## Data flow

1. The hook reads the session and sets `locals.user` and `locals.accessToken`.
2. The server loader authorizes and creates an API client for that request.
3. The client calls Musify.Api with the server-held token.
4. The loader applies pure transformations and returns safe page data.
5. The page passes data to components through props; components report interactions upward.

Mutations use a form action or a BFF endpoint that validates input and calls the backend. Do not add an endpoint that only duplicates a loader. Keep filters and pagination in the URL when they should survive refresh or be shared. Backend errors are handled at the request boundary.

## State

- Local interaction state in the component (`$state`, `$derived`).
- Context only for state shared by a real subtree, such as the persistent player, created per layout instance and never as a module singleton during SSR.
- Authentication lives in server sessions. Only the safe user profile reaches the browser.
- Do not copy loaded server data into a global store without a concrete synchronization need.
- Initialize browser audio only in the browser and release it when its owner is destroyed.

## Types and styles

- Use generated SvelteKit and OpenAPI types at boundaries. Local prop types stay next to their component. Promote a type to `types/` only when it is a real shared contract.
- No separate DTO, entity and view-model copies of the same structure.
- Reusable Figma variables live in `theme/tokens.css` with explicit dark and light scopes. Shared sizing contracts live in `theme/component-tokens.css`. Component styles stay scoped in the component.
- The approved login/register page stays native HTML with no custom styles: no global reset or theme styling may restyle it.
- Icons come from Iconify as per-icon local data imports, never remote name strings and never a whole collection. Original brand artwork stays an asset.
- No component catalog page, demo route, mobile layout or missing-state screen without a design or explicit authorization.

## BFF endpoints

- Authenticated endpoints forward the access token only to the API and return private, non-cacheable responses.
- Mutations also require the application's origin.
- Rebuild supported request fields; never forward arbitrary paths, user ids or storage details from the caller.
- Subject ids are strings and are never converted to JavaScript numbers.
- Server-side artwork endpoints stream validated raster images from the cover routes, so storage keys and tokens never appear in browser URLs.

## Playback ownership and protocol

- `player/controller.ts` is the abstract native audio base (media events, stream cancellation, transport, volume, listening reports). `RemotePlaybackController` sends all queue commands to the backend and applies authoritative snapshots. `PreviewPlaybackController` only displays fixture state. An anonymous controller plays one track with an empty queue.
- The persistent authenticated layout owns one `PlaybackSession`, so navigation inside the group never restarts playback. Never export a mutable controller singleton or create an Audio element during SSR.
- `player/listen-tracker.ts` owns cumulative listening progress: it excludes discontinuities, reports periodically and on pause or change, retains failed reports for a later flush, and must be flushed when the page hides.
- The stream endpoint returns a single AAC `.m4a` served with HTTP range requests (the field is still called `manifestUrl`). Native audio is enough; no HLS. Media bytes flow from the gateway to the browser, and only the scoped media ticket reaches the browser.
- Treat media URLs as credentials: never persist or log them.
- The audio device owns progress and completion reports. Other tabs control it through typed commands and observe snapshots through the SignalR-to-SSE relay. Explicit transfer uses `DevicePicker` and the `Transfer` command. Position revisions recover same-entry seeks and restarts. See [playback-queue.md](playback-queue.md).
- Queue entries carry occurrence ids separately from track ids; queue actions use occurrence ids.
- `player/library.ts` coordinates favorites separately from audio. Both hearts derive from one liked-id collection, controls stay disabled until the state is known or while a toggle is pending, and the server-returned boolean is applied to the original track. A lost toggle triggers a fresh read, never a retry.

## Library and playlist management

- Favorites, playlists and tracks are read with complete pagination and fail rather than return a partial result.
- Playlist ownership is membership in the user's complete personal collection, since the DTO has no owner id. Public visibility never grants edit permission. The backend is the final authority.
- Cover uploads reserve exact byte size, upload directly to storage without credentials, then confirm. Quotas and expiry stay backend-owned.
- A lost mutation confirmation is uncertain: do one authoritative read, never repeat the mutation, and lock the control until refreshed. Creating an album and adding songs are separate backend operations, so a partial result locks creation.
- `app:playlists` is the shared invalidation dependency for the library and sidebar.
- Removing a song from a playlist or deleting a playlist keeps the current audio and queue.
- Clearing an existing description is not supported by the backend and is rejected.

## Upload

- `upload/controller.ts` owns the files, draft metadata, object URLs and sequential upload state. Disposal aborts requests and revokes URLs.
- For each draft: reserve storage, upload both originals directly, confirm with `POST /tracks`. The BFF never buffers audio and permits only reservation and confirmation.
- A failed transfer or uncertain confirmation stops the batch and is never retried automatically, because creation is not idempotent.
- Uploaded means created; processing may still be pending.
- The review table is read-only. Each row's Edit action opens `UploadEditDialog` (cover, title, genres, explicit content, remove file), on desktop and on compact widths. Removing a file from the dialog asks for confirmation first.

## Editing dialogs

- `ui/EditDialog.svelte` is the shared shell: a centered modal over a blurred backdrop on desktop, full screen at 1024 px or less, with focus trapping, Escape and backdrop dismissal, and a Cancel action. While `isBusy` is set it refuses to close so a save result stays visible.
- `AdminEditDialog`, `music/SongEditDialog` and `upload/UploadEditDialog` build on it. Their fields are shared too: `ui/TextField`, `ui/SwitchField`, `ui/CoverField` and `catalog/GenreField`, which applies the genre compatibility rules from `canAddGenre()` in `data/upload.ts`.
- `ui/Dropdown` renders its menu in the top layer (`popover`) and positions it against its trigger, opening upwards when there is no room below, so dialogs and scrolling panels never clip it.

## Search, music and discovery

- Song search requests 24 results per page and appends pages as the user scrolls. Selecting a song queues only the loaded results. Categories without an inspected screen stay inactive. No album or user result is synthesized from tracks.
- The user's songs come from an endpoint that lists associations, so filter by the exact string `ownerUserId`. Pending, processing, failed and illustrative songs never request playback.
- `/music` lists songs read-only. The Edit action, or tapping a song on compact widths, opens `SongEditDialog`, which saves the title, genres and cover through `saveTrackDraft`. Illustrative songs can be edited but not saved.
- Coauthors are invitations: `GET /tracks/users/{userId}` returns accepted coauthors and every invitation with its status, merged by `toTrackCoauthors()`. In the dialog, `music/CoauthorField` looks users up through `/api/search/users`. On save, `syncTrackCoauthors()` removes each coauthor taken off the list (`DELETE /api/tracks/{id}/coauthors/{userId}`) and invites the new ones in one `POST /api/tracks/{id}/coauthors`; users kept on the list, including pending and declined invitations, are left unchanged.
- The explicit flag is shown read-only: the API only accepts it when the song is created (`ChangeTrackRequest` has title and genres only).
- Mixed discovery results use the real album and username filters, bounded full pagination, and local matching of public playlist names. Private playlist metadata is never exposed.
- A public profile validates the subject id, uses only public collections and filters visibility again. Follow and unfollow require authentication and origin and refuse self-follow.
- Fixtures exist only behind the development-only preview flag and never become real-service fallbacks. Missing metadata (artist, role, counts, ranking, album association, added date) stays blank.

## Layout

- On desktop, `AppShell` owns the fixed panel, top bar, sidebar, player and independent queue. Each designed route marks its outer element `data-page-content`, which is the scroll owner (search's observer relies on it). Tables grow with their rows.
- Scrollbars are hidden globally (`theme/scrollbars.css`); native scrolling is kept.
- The tablet threshold is 1024 px, supported by the two inspected sidebar variants. Smaller widths have no design.
- Menus own their geometry, submenu state, dismissal and focus restoration. Playlist mutation locks are shared per layout instance, never module state.

## Administration (illustrative)

- `routes/(app)/admin/` renders the designed administration screens. Its `+layout.server.ts` calls `loadAdminCatalog` (`server/admin.ts`): in development demo mode without a session it returns the fixture; for a session with the administrator role it reads the `/admin/*` API endpoints and maps them with the pure functions in `data/admin.ts`; everyone else gets 404. Pages read `data.admin` and never import `server/`.
- The administrator role comes from the `urn:zitadel:iam:org:project:roles` claim of the access token (`server/roles.ts`), read in `hooks.server.ts` into `locals.isAdministrator`. It only decides what the WebApp shows; the API authorizes every admin request on its own.
- `components/admin/` holds the shared pieces: `AdminDataTable` (one table on desktop, cards at 1024 px or less), `AdminEditDialog` (built on the shared `ui/EditDialog`) and the filter and storage components. Filtering, formatting and the storage summary are pure functions in `data/admin.ts`.
- While the admin area is available (an administrator session, or the demo preview), the sidebar always includes the admin group, the user bottom bar ends with More (which opens the admin overview), and admin routes swap in the admin bottom bar and the administration top bar. Without it, the last user entry stays Profile.

## Creating files

Create a file when a separate responsibility is easier to understand, two consumers share a contract, a section has its own boundary, an operation becomes testable alone, or a browser/server boundary must be enforced. Otherwise keep the code together. Before adding a file, name its owner, consumers and what it removes from another file.

Tests cover behavior and risk, not every file. Apply this structure as verified features are implemented; do not reorganize working modules to look more elaborate. Update this guide when a boundary changes.
