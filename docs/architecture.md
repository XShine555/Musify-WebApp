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
- Typed props and callbacks: the component reports an action and its owner decides what to do. `ui/LoadError` is the one exception: its retry defaults to reloading the page data with `invalidateAll`, and a caller may pass its own `onRetry`.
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
- The approved login page stays native HTML with no custom styles: no global reset or theme styling may restyle it.
- Icons come from Iconify as per-icon local data imports, never remote name strings and never a whole collection. Original brand artwork stays an asset.
- No component catalog page, demo route, mobile layout or missing-state screen without a design or explicit authorization.

## Shared modules

- `#lib` imports omit `.ts` and keep `.svelte`, `.svelte.ts` and `.css` explicit. `package.json` `imports` is the single source of truth for the prefixes, and TypeScript, Vite and Vitest read it.
- `data/ids.ts` (`isUuid`, `isApiUserId`) and `data/guards.ts` (`isRecord`, `isNonnegativeInteger`, `parseCount`) are the shared validators. Wire data is narrowed with them instead of cast. `data/limits.ts` holds the text limits shared by forms and validators.
- `data/artwork.ts` owns `ARTWORK_SIZES` and `coverPath()`, the only place that builds `/api/{kind}/{id}/cover` URLs.
- `server/cover-upload.ts` validates cover reservation requests and responses for tracks, albums and playlists.
- `utils/` holds the generic helpers: `debounce.ts` (search inputs), `context-menu-position.ts` and `context-menu-dismissal.ts` (geometry and dismissal used by `ui/ContextMenuSurface.svelte`), `route-case.ts` (case-insensitive routes for `reroute`; a test keeps its list in step with `src/routes`).
- `layout/` holds shared shell state: `navigation.ts` (links and route metadata), `sidebar.ts` (the sidebar cookie) and `route-heading.ts` (the context a page uses to set its subtitle).
- `collections/music-commands.svelte.ts` (`MusicCommands`) dispatches playback and context-menu actions for the layout. `playlists/deletion-flow.svelte.ts` and `removal-flow.svelte.ts` own the delete-playlist and remove-song flows, shared by the layout and `PlaylistView`, on top of `PlaylistMutationCoordinator`.
- `admin/admin-list.svelte.ts` (URL search, streamed first page and infinite pages) and `admin/admin-deletion.svelte.ts` (target, reason and request state) back the administration list pages. `utils/remote-search.svelte.ts` (`RemoteSearch`) searches the server for the administration pickers, only while their menu is open.
- `player/audio-preferences.ts` stores volume and mute in `localStorage` and clamps the volume; `PlaybackSession` uses it.
- Design tokens added for shared behavior: `--musify-z-index-*` (the stacking order of dropdowns and menus; modals use the top layer), `--musify-disabled-opacity` and `--musify-disabled-opacity-low`, and `--musify-switch-*` (the switch track and thumb). Components use them instead of literals.
- `docs/design-references/` keeps the original Figma icon and brand exports. They are not imported by the app; `src/lib/assets/` holds only the favicon fallback and the fonts.

## BFF endpoints

- Authenticated endpoints forward the access token only to the API and return private, non-cacheable responses.
- Mutations also require the application's origin.
- `server/endpoint.ts` holds the shared endpoint steps: `requireUser`, `requireSameOrigin`, `readJsonBody`, `privateJson`, `noContent` and `toUpstreamStatus`. Each endpoint calls them explicitly, so a mutation without `requireSameOrigin` is visible in review.
- Rebuild supported request fields; never forward arbitrary paths, user ids or storage details from the caller.
- Subject ids are strings and are never converted to JavaScript numbers.
- Covers are private and fresh for 5 minutes. After that the browser shows its copy while it checks the entity tag in the background (`stale-while-revalidate`), and an unchanged cover answers 304. They cannot use a permanent versioned URL: the API does not change `updatedAt` when a new picture finishes processing.
- Server-side artwork endpoints stream validated raster images from the cover routes, so storage keys and tokens never appear in browser URLs.

## Playback ownership and protocol

- `player/controller.ts` is the abstract native audio base (media events, stream cancellation, transport, volume, listening reports). `RemotePlaybackController` sends all queue commands to the backend and applies authoritative snapshots. `PreviewPlaybackController` only displays fixture state. An anonymous controller plays one track with an empty queue.
- The persistent authenticated layout owns one `PlaybackSession`, so navigation inside the group never restarts playback. Never export a mutable controller singleton or create an Audio element during SSR.
- `player/listen-tracker.ts` owns cumulative listening progress: it excludes discontinuities, reports periodically and on pause or change, retains failed reports for a later flush, and must be flushed when the page hides.
- The stream endpoint returns a single AAC `.m4a` served with HTTP range requests (the field is still called `manifestUrl`). Native audio is enough; no HLS. Media bytes flow from the gateway to the browser, and only the scoped media ticket reaches the browser.
- Treat media URLs as credentials: never persist or log them.
- The audio device owns progress and completion reports. Other tabs control it through typed commands and observe snapshots through the SignalR-to-SSE relay. Explicit transfer uses `DevicePicker` and the `Transfer` command. Position revisions recover same-entry seeks and restarts. See [playback-queue.md](playback-queue.md).
- `ui/RangeSlider` with `onCommit` keeps a draft while the user drags or holds an arrow key and reports one value per gesture, so a seek is one `Seek` command. The volume slider has no `onCommit` and applies every movement.
- Queue entries carry occurrence ids separately from track ids; queue actions use occurrence ids.
- `player/library.ts` coordinates favorites separately from audio. Both hearts derive from one liked-id collection, controls stay disabled until the state is known or while a toggle is pending, and the server-returned boolean is applied to the original track. A lost toggle triggers a fresh read, never a retry.

## Library and playlist management

- Favorites, playlists and tracks are read with complete pagination and fail rather than return a partial result. A view that shows a few items (a profile) passes `limit` to `collectLibraryItems`, which stops reading pages once it has them.
- Playlist counts come from `trackCount` in the list response. The BFF does not look a playlist up before changing it: the API checks the permission and its refusal is passed on.
- `Playlist.role` (`Owner`, `CoAuthor` or `None`) decides what the viewer may do: owners and co-authors edit the details, cover and songs; only the owner deletes the playlist or changes its visibility. A user's playlist collection also lists the ones they co-author, so being in it is not ownership. An unknown role grants nothing. The backend is the final authority.
- Cover uploads reserve exact byte size, upload directly to storage without credentials, then confirm. Quotas and expiry stay backend-owned.
- A lost mutation confirmation is uncertain: do one authoritative read, never repeat the mutation, and lock the control until refreshed. Creating an album and adding songs are separate backend operations, so a partial result locks creation.
- `app:playlists` is the shared invalidation dependency for the library and sidebar.
- Removing a song from a playlist or deleting a playlist keeps the current audio and queue.
- Clearing an existing description is not supported by the backend and is rejected.

## Upload

- `upload/controller.ts` owns the files, draft metadata, object URLs and sequential upload state. Disposal aborts requests and revokes URLs.
- For each draft: reserve storage, upload both originals directly, confirm with `POST /tracks`. The BFF never buffers audio and permits only reservation and confirmation.
- A creation the server rejects (4xx) leaves the draft editable; a lost response or a 5xx is uncertain and locks it.
- A failed transfer or uncertain confirmation stops the batch and is never retried automatically, because creation is not idempotent.
- Uploaded means created; processing may still be pending.
- The review table is read-only. Each row's Edit action opens `UploadEditDialog` (cover, title, genres, explicit content, remove file), on desktop and on compact widths. Removing a file from the dialog asks for confirmation first.

## Editing dialogs

- `ui/ModalFrame.svelte` is the one modal frame: a native `<dialog>` opened with `showModal()` (top layer, inert background, focus containment, nested modals stack naturally), a blurred backdrop, Escape and backdrop dismissal, initial focus and focus restore. While `isBusy` is set it refuses to close so a save result stays visible. `ui/EditDialog.svelte` (form shell, full screen at 1024 px or less, Cancel action), `ui/AlertModal.svelte` (confirmation) and `playlists/PlaylistEditor.svelte` build on it. `PlaylistEditor` keeps its own fields because its Figma layout (uppercase labels, 240 px cover, mobile switch grid) differs from `TextField`, `CoverField` and `SwitchField`.
- `ui/ContextMenuSurface.svelte` is the one context menu frame: positioning next to the pointer, the playlist submenu (left or right of the menu, opened by hover, click or ArrowRight), dismissal and keyboard navigation. `collections/MusicContextMenu` (track, playlist and mix actions) and `albums/AlbumContextMenu` provide the rows; `playlists/PlaylistPicker` is the submenu content.
- `AdminEditDialog`, `music/SongEditDialog` and `upload/UploadEditDialog` build on it. Their fields are shared too: `ui/TextField`, `ui/SwitchField`, `ui/CoverField` and `catalog/GenreField`, which applies the genre compatibility rules from `canAddGenre()` in `data/upload.ts`.
- `ui/Dropdown` renders its menu in the top layer (`popover`) and positions it against its trigger, opening upwards when there is no room below, so dialogs and scrolling panels never clip it.

## Search, music and discovery

- Song, album and user search request 24 results per page and append pages as the user scrolls (`InfinitePages` with `ui/InfiniteScrollTrigger`, which also offers the retry). Selecting a song queues only the loaded results. Categories without an inspected screen stay inactive. No album or user result is synthesized from tracks.
- The user's songs come from an endpoint that lists associations, so filter by the exact string `ownerUserId`. Pending, processing, failed and illustrative songs never request playback.
- `/music` lists songs read-only. The Edit action, or tapping a song on compact widths, opens `SongEditDialog`, which saves the title, genres and cover through `saveTrackDraft`. Illustrative songs can be edited but not saved.
- Coauthors are invitations: `GET /tracks/users/{userId}` returns accepted coauthors and every invitation with its status, merged by `toTrackCoauthors()`. In the dialog, `music/CoauthorField` looks users up through `/api/search/users`. On save, `syncTrackCoauthors()` removes each coauthor taken off the list (`DELETE /api/tracks/{id}/coauthors/{userId}`) and invites the new ones in one `POST /api/tracks/{id}/coauthors`; users kept on the list, including pending and declined invitations, are left unchanged.
- The explicit flag is shown read-only: the API only accepts it when the song is created (`ChangeTrackRequest` has title and genres only).
- A search category loads its own page and asks only for the counts of the others (`loadSearchResults` in `server/discovery-search.ts`). The mixed results load only for "All".
- Mixed discovery results use the real album and username filters, bounded full pagination, and local matching of public playlist names. Private playlist metadata is never exposed.
- A public profile validates the subject id, uses only public collections and filters visibility again. Follow and unfollow require authentication and origin and refuse self-follow.
- Fixtures exist only behind the development-only preview flag and never become real-service fallbacks. Missing metadata (artist, role, counts, ranking, album association, added date) stays blank.

## Streamed page data

- A `load` awaits only what decides the response (session, redirects, parameter validation) and returns API data unawaited through `streamData` (`lib/server/stream.ts`). Demo fixtures are returned ready.
- A page reads it with `Streamed` (`lib/utils/streamed.svelte.ts`). A failure shows `LoadError`.
- While data is on the way, a view renders its real markup with placeholder data (`lib/data/placeholders.ts`) instead of a separate skeleton, so sizes, columns and breakpoints match. `.musify-skeleton` marks the loading container or row and `data-bone` the parts that show data (`theme/skeleton.css`). A component that gains a data field marks it too. `LoadingStatus` announces the wait.
- Reloading the same page keeps the current items until the new ones arrive. Use `refreshData` instead of `invalidate` when the code continues with the new data.
- A missing playlist, album, mix or profile is reported inside the page: the status is already sent when the data fails.

## Layout

- On desktop, `AppShell` owns the fixed panel, top bar, sidebar, player and independent queue. Each designed route marks its outer element `data-page-content`, which is the scroll owner. Tables grow with their rows.
- Scrollbars are hidden globally (`theme/scrollbars.css`); native scrolling is kept.
- The tablet threshold is 1024 px, supported by the two inspected sidebar variants. Smaller widths have no design.
- Menus own their geometry, submenu state, dismissal and focus restoration. Playlist mutation locks are shared per layout instance, never module state.

## Administration

- `routes/(app)/admin/` renders the designed administration screens. Its `+layout.server.ts` calls `loadAdminCatalog` (`server/admin.ts`): in development demo mode without a session it returns the fixture; for a session with the administrator role it reads the `/admin/*` API endpoints and maps them with the pure functions in `data/admin.ts`; everyone else gets 404. Pages read `data.admin` and never import `server/`.
- Administrators save through the BFF endpoints under `routes/api/admin/`. `lib/admin/changes.ts` sends `PUT` edits and `POST` deletions with a reason, and `server/admin-mutations.ts` (`changeAdmin*`, `deleteAdminResource`) validates them and calls `/admin/*`, removing co-authors first. The cover and the explicit flag are not saved because the admin contracts have none.
- The administrator role comes from the `urn:zitadel:iam:org:project:roles` claim of the access token (`server/roles.ts`), read in `hooks.server.ts` into `locals.isAdministrator`. It only decides what the WebApp shows; the API authorizes every admin request on its own.
- `components/admin/` holds the shared pieces: `AdminDataTable` (one table on desktop, cards at 1024 px or less), `AdminEditDialog` (built on the shared `ui/EditDialog`) and the filter and storage components. Filtering, formatting and the storage summary are pure functions in `data/admin.ts`.
- While the admin area is available (an administrator session, or the demo preview), the sidebar always includes the admin group, the user bottom bar ends with More (which opens the admin overview), and admin routes swap in the admin bottom bar and the administration top bar. Without it, the last user entry stays Profile.

## Creating files

Create a file when a separate responsibility is easier to understand, two consumers share a contract, a section has its own boundary, an operation becomes testable alone, or a browser/server boundary must be enforced. Otherwise keep the code together. Before adding a file, name its owner, consumers and what it removes from another file.

Tests cover behavior and risk, not every file. Apply this structure as verified features are implemented; do not reorganize working modules to look more elaborate. Update this guide when a boundary changes.
