# Application architecture

This document defines the architecture of `web-app`, the independent replacement for `web-player`. The goal is a small, readable SvelteKit application with clear boundaries and as few files as the responsibilities actually require.

All documentation and code comments are written in English. Follow [AGENTS.md](../AGENTS.md) for naming, formatting, verification, and design fidelity.

## Architectural choice

Use SvelteKit SSR with a lightweight Backend for Frontend in front of Musify.Api. The .NET backend owns business rules, permissions, persistence, catalog processing, and streaming authorization. SvelteKit owns web navigation, page composition, server-held authentication, and the translation between browser requests and backend contracts.

Use functions and focused modules. Do not introduce a generic repository layer, dependency-injection container, base service class, or separate domain/application/infrastructure trees for this frontend. Introduce an abstraction only when a concrete responsibility, reuse requirement, or external boundary justifies it.

The replacement reuses the existing Zitadel application and API contracts. Its source files, dependencies, generated schema snapshot, build, and cookie namespace remain independent of the previous client.

## Directory guide

The current server files remain in place. The presentation directories below are destinations for future implementation, not instructions to create empty folders.

```text
src/
  routes/
    +layout.svelte
    +layout.server.ts
    +page.svelte
    auth/
    api/tracks/
    health/
  lib/
    components/
      ui/
      layout/
      music/       # Existing-track management only
      upload/
      albums/
      playlists/
      search/
      catalog/     # Shared catalog presentation
      collections/
      home/
      player/
    server/
      config.ts
      authorization.ts
      oidc.ts
      session.ts
      return-to.ts
      api-client.ts
      api.ts
      home.ts
    api/
      schema.d.ts
    types/
      auth.ts
      music.ts
    data/
      home.ts
    theme/
    player/
    assets/
  hooks.server.ts
  env.ts
tests/
scripts/
docs/
```

Create each directory only when it has actual contents. Other verified Figma features may receive a component directory when implemented; do not pre-create a directory for every proposed screen.

## Responsibility boundaries

| Location                               | Owns                                                                                          | Must not own                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `routes/+page.svelte` and page routes  | Page composition, route data, and page-specific interaction coordination                      | OIDC internals, API credentials, or a second implementation of backend business rules |
| `+page.server.ts`, `+layout.server.ts` | Authorization, request-specific data loading, and safe serializable output                    | Markup, global user state, or serialized tokens                                       |
| Route actions and `+server.ts`         | Validate browser input, enforce permissions, call services, and map results to HTTP responses | Reusable presentation logic or a catch-all business service                           |
| `components/`                          | Display typed input and communicate user interactions                                         | Private configuration, session cookies, or server module imports                      |
| `server/`                              | Private configuration, OIDC, encrypted sessions, backend integration, and protocol errors     | Browser presentation or shared mutable user state                                     |
| `data/`                                | Pure domain transformations required by the interface                                         | Network calls, cookies, DOM access, or permission decisions                           |
| `theme/`                               | Figma-derived tokens and theme selection, when implemented                                    | Unrelated component styles or audio state                                             |
| `player/`                              | Shared playback state and browser audio lifecycle, when implemented                           | OIDC credentials or music presentation markup                                         |
| `types/`                               | Small contracts genuinely shared across modules                                               | A separate file for every local type or duplicated generated API contracts            |
| `api/schema.d.ts`                      | Generated backend request and response types                                                  | Handwritten business logic                                                            |
| `assets/`                              | Actual static assets exported from the design and licensed font files                         | Placeholder artwork invented to fill a missing design                                 |

Keep a small operation directly in its route when extraction would add no clarity. Extract protocol handling, reused transformations, or complex orchestration into the relevant module rather than growing the route indefinitely.

## Where to put components

Use **one flat directory per meaningful responsibility**, with one Svelte file per extracted component.

| Directory                 | Component criteria                                         | Examples, only if supported by Figma                           |
| ------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------- |
| `components/ui/`          | Reusable controls without domain-specific knowledge        | Button, icon button, search input                              |
| `components/layout/`      | Shared application shell and navigation                    | SideBar, TopBar                                                |
| `components/music/`       | Existing-track management presentation                     | ManagedSongTable, SongVisualEditor, retained ManagedSongEditor |
| `components/upload/`      | New-file upload and draft presentation                     | UploadReview, UploadEditor, UploadSongRow                      |
| `components/albums/`      | Album presentation and creation sections                   | AlbumGallery, AlbumSongTable                                   |
| `components/playlists/`   | Playlist presentation, editing, and selection              | PlaylistGallery, PlaylistEditor, PlaylistPicker                |
| `components/search/`      | Search result composition and user result presentation     | SearchOverview, UserResults                                    |
| `components/catalog/`     | Shared track identity, rows, results, and metadata display | TrackIdentity, SongTable, SongResults                          |
| `components/collections/` | Presentation shared by collection types and their actions  | CollectionHeader, MusicContextMenu                             |
| `components/home/`        | Substantial Home-specific sections                         | Hero, listening statistics                                     |
| `components/player/`      | Playback presentation                                      | Player bar, queue                                              |

These examples are placement guidance, not permission to invent a component or visual state.

- Keep a small, single-use fragment inline when extracting it would make the page harder to follow.
- Extract a component when it has a distinct visual responsibility, substantial interaction logic, or actual reuse. A substantial page-specific section is a valid component even when used once.
- Reuse music components across Home, search, and library instead of copying the same row or card into each feature directory.
- Keep `TrackRow.svelte` as a file, not a directory containing `index.svelte`, `types.ts`, `constants.ts`, `helpers.ts`, and `styles.css` by default.
- Keep prop types, short helpers, and component-specific constants inside the component unless another module needs them.
- Use typed props and callback props for interactions. The component reports an action; its owner decides whether to navigate, submit, or update playback.
- Do not add a wrapper component that only forwards every prop and adds no responsibility.
- Import components from their actual files. Avoid barrel exports and index files that hide dependencies or mix browser-safe and server-only modules.

A page composes sections. A section composes reusable controls and music elements. A control does not import a page or section. Avoid circular dependencies between feature component directories.

## Server modules already present

| Module             | Responsibility                                                                       |
| ------------------ | ------------------------------------------------------------------------------------ |
| `config.ts`        | Read and validate private service settings                                           |
| `authorization.ts` | Construct login/register authorization URLs with PKCE, state, and nonce              |
| `oidc.ts`          | Provider discovery, client authentication, claims, and token refresh                 |
| `session.ts`       | Encode, validate, chunk, restore, and clear encrypted session cookies                |
| `return-to.ts`     | Validate internal redirect destinations                                              |
| `api-client.ts`    | Construct a typed API client from explicit request-specific inputs                   |
| `api.ts`           | Bind the client to application configuration and translate authorization/API results |

`hooks.server.ts` restores the request's session and populates `locals`. It coordinates these modules; do not move their entire implementations into the hook.

Do not split these modules into directories or create one file for every function. Add a feature-specific server module only when the feature has reusable or complex server behavior. An ordinary typed API request can remain in its route loader.

## Data flow

For a server-rendered page:

1. The hook reads the current request's session and sets `locals.user` and `locals.accessToken`.
2. The server loader authorizes access and creates an API client for that request.
3. The client calls Musify.Api with the server-held token.
4. The loader applies any required pure transformation and returns safe page data.
5. The page composes components and passes data through props.
6. Components report interactions to the page or the appropriate shared browser controller.

For mutations, a form action or an explicitly required BFF endpoint validates input and calls the backend. Reuse SvelteKit forms and loaders before adding a separate browser data-fetching framework. Do not add a BFF endpoint that merely duplicates a server loader without a browser interaction requiring it.

Keep search filters and pagination in the URL when they should survive refresh or be shareable. Backend errors are handled at the request boundary; designed UI states belong to presentation. Report missing error-state designs instead of inventing screens.

## State ownership

- Keep local interaction state in the component using `$state`; derive computed values with `$derived`.
- Use props and callbacks for nearby parent/child communication.
- Introduce context only for state shared by a real component subtree, such as the persistent player. Create its state per layout instance, not in a mutable module singleton during SSR.
- Store authentication state in server sessions; expose only the safe user profile to the browser.
- Do not copy loaded server data into another global store without a concrete synchronization requirement.
- Keep playback presentation in `components/player/` and playback behavior in `lib/player/`. Initialize browser audio only in the browser and release resources when its owner is destroyed.

A global store is not the default answer to passing data between components.

## Types and transformations

Use generated SvelteKit route types and OpenAPI types at framework and API boundaries. Keep local prop types next to their component. Promote a type to `lib/types/` when it is a meaningful shared contract, not simply because it exists.

Use a focused file such as `data/tracks.ts` for related pure transformations only when they are needed. A short formatting helper used once can remain next to its consumer. Add a generic `utils/` directory only for actually shared, domain-independent utilities; do not use it as an unclassified code bin.

Do not create separate DTO, entity, model, and view-model copies of the same structure. Introduce a presentation model only when the interface requires a meaningful transformation.

## Styles, assets, and design fidelity

Keep `sidebar` and `placeholder` as complete words when normalizing Figma names: `SideBar` becomes `sidebar`, and `PlaceHolder` becomes `placeholder`.

- Keep reusable Figma-derived variables in `theme/tokens.css` when that source is implemented.
- Name Figma-derived CSS tokens directly after the full Figma variable path, converting separators and camel case to kebab case with the `--musify-` prefix. Preserve words and meaning instead of abbreviating them: `Radius/FullyRounded` becomes `--musify-radius-fully-rounded`, and `FontFamily/DmSans` becomes `--musify-font-family-dm-sans`. Figma web-syntax hints can use different names; the full design name is the naming authority for this project.
- Keep application-owned shared sizing contracts in `theme/component-tokens.css` only when actual callers consume them. These descriptive role names capture existing source measurements and are not claims of Figma variable bindings. Keep one-off role variables in their owning component or route.
- `theme/tokens.css` contains the returned Figma variables and explicit dark/light scopes. `theme/fonts.css` declares the self-hosted DM Sans font. AppShell imports both once and sets its `data-theme` explicitly. Native authentication stays outside this theme scope.
- Keep component-specific styles scoped within their Svelte file. Extract shared styles only for genuine reuse.
- Use the exact variable bindings and theme variants from Figma, including different accent values across themes.
- Keep the approved login/register page as native HTML without custom styles. Do not apply a global reset or theme styling that silently restyles it.
- Prefer Iconify for standard interface icons, following the icon policy below. Keep original custom brand artwork as assets. Catalog artwork remains data-driven.
- Do not build a component catalog page, demo route, mobile layout, or missing state screen without a corresponding design or explicit authorization.

## Implemented component contracts

### Icon policy

The user prefers **Iconify**. Use `@iconify/svelte` with individually imported `IconifyIcon` data from `@iconify-icons/{collection}/{icon}` packages. Pass data objects, never remote icon-name strings. This lets the component render SVG during SSR without requesting the Iconify API, as described in the [official Svelte documentation](https://iconify.design/docs/icon-components/svelte/#sveltekit) and [per-icon package guidance](https://iconify.design/news/2026.html#revival-of-iconify-icons-packages). Do not import a whole collection or maintain a mutable application icon registry.

Material Symbols is the primary mapping for Material-style navigation, player and music controls. Existing Ant Design data imports remain where their visual mapping was already established. Keep new icons within the collection used by their control family; do not mix collections arbitrarily. These are semantic library mappings, not claims that every shape exactly matches Figma. Preserve the designed placement, size, color and state, and record visible shape differences. Do not trace standard replacement paths, fetch icons at runtime, or invent a missing visual state. The Musify brand symbol remains an original SVG asset.

Icon data packages supply local paths; application TS and Svelte files must not define standard icon paths. Historical exports in `assets/icons/` are verification references, not the default implementation strategy.

### Controls

- `components/ui/Button.svelte` receives `label`, `variant` (`primary` or `secondary`), and native button attributes/callbacks. Its default type is `button`; form submission requires `type="submit"`. Disabled behavior uses native HTML semantics. No missing disabled, hover, loading, or animation design is fabricated.
- `components/layout/NavigationItem.svelte` receives `label`, `href`, local Iconify `icon` data, and `state` (`active` or `default`), plus native anchor attributes/callbacks. It exposes the active destination through `aria-current="page"`. The parent owns destination selection; the component derives icon/text color from the active state and theme tokens. Its width follows the navigation container; the inspected Figma container supplies 208 px.
- Both components keep their prop types and scoped styles in the same file. They preserve native focus behavior and have no authentication, API, theme-selection, or routing-policy responsibility.
- Standard icons use local Iconify data. Original SVG exports remain historical references; the brand assets remain active implementation assets.

- `components/ui/IconButton.svelte` receives an accessible `label`, local `IconifyIcon` data, and a verified `variant`: `inline` (24 px), `notification` (42 px), or `play` (48 px accent circle). `tone` selects secondary or accent icon color; the play variant uses on-accent color. It forwards native button attributes and callbacks, including `disabled` and `aria-pressed`, and defaults to `type="button"`. Its parent owns the operation and icon selection; the component does not manage audio or invent a toggle appearance.
- `components/ui/SearchField.svelte` receives an accessible `label`, local Iconify `icon` data, a bindable string `value`, and native input attributes/callbacks. The parent supplies the designed placeholder, query name, form destination, and search operation. The field fills its container and preserves the inspected 46 px height; TopBar supplies the 350 px desktop width. It performs no requests or navigation itself.
- `components/ui/Avatar.svelte` displays supplied `initials` in the designed 42 px accent circle. It does not derive initials from a session, create a profile destination, or introduce an image-avatar variant. The parent owns any profile link and accessible full name.
- `components/ui/RangeSlider.svelte` receives an accessible `label`, a bindable numeric `value`, numeric `min`, `max`, and `step`, and native input attributes/callbacks. `progress` shows the accent fill and 12 px thumb; `volume` uses the primary-text fill without a visible thumb. It fills its parent; the inspected player supplies 272 px for progress and 115 px for volume. Native range input handles keyboard/pointer interaction and form semantics; decorative tracks are hidden from assistive technology. The parent owns seeking, time formatting and volume application; PlaybackSession restores and persists volume and mute preferences.
- Historical icon-export provenance is in `assets/icons/README.md`; brand symbols have their own asset README. Imports remain direct; no component registry, barrel, or companion prop-type files are required.

Verify isolated components with a temporary browser harness rather than adding a product demo route. The first two verification passes used headless Chrome with loaded fonts and exported assets, then removed each harness. This verifies presentation contracts and native interaction; it does not establish a working catalog search or audio player.

### Application layout

- `components/layout/AppShell.svelte` composes `sidebar`, `topBar`, `player`, and page-content snippets. It owns the viewport container, explicit theme scope, persistent player area, and scrollable main content. It imports tokens/fonts only when the designed shell is used. It is not applied to the native authentication route.
- `components/layout/SideBar.svelte` receives primary/library navigation arrays, the active destination, the current user's playlists, and theme. The server layout loads the owned playlist collection and shares the `app:playlists` dependency so acknowledged changes refresh the sidebar. It links each playlist below Library and Favorites, showing its 30 px cover or the inspected plain cover surface when artwork is absent; it omits the section when the collection is empty.
- `components/layout/TopBar.svelte` receives greeting, subtitle, display name, initials, profile href, search form action, a bindable query, and a notifications callback. Its GET form communicates the query through `query`; its owner must supply an implemented search destination before mounting it in the product. It does not retrieve a session or fabricate a notification feed.
- `components/player/PlayerBar.svelte` receives a `PlaybackTrack`, actual duration/position/volume, like semantics, and explicit action callbacks. It composes IconButton and RangeSlider; it forwards seek and volume values to its owner. Playback duration formatting stays local. It does not create an Audio element, authenticate streams, maintain a queue, or guess paused/muted appearances.
- `components/player/NowPlayingQueue.svelte` receives the current track, ordered upcoming tracks, like semantics, and close/like callbacks. It renders the inspected queue rows and dynamic covers. Its owner handles visibility, ordering, and playback. It does not invent an empty-queue screen.
- `types/music.ts` contains the small `PlaybackTrack` presentation contract shared by the two player components. It does not duplicate the generated API schema; the loading/controller boundary will perform any required conversion.

The shell uses the source's 240 px desktop SideBar and 80 px tablet SideBar. A container query switches at 1024 px, the inspected tablet component width. This threshold is an implementation decision supported by those two variants, not a breakpoint value explicitly provided by Figma. No custom mobile variant has been introduced. Validate smaller widths separately and report the missing mobile design.

SideBar does not turn the large source frame's 799 px bottom padding into a mandatory scroll spacer: the container fills the remaining viewport height. TopBar remains 94 px and PlayerBar 96 px. The queue's 285 px width is its component contract; its placement relative to Home content belongs to the page composition. The temporary layout harness uses mock content only for verification and is removed afterward. Product mounting remains part of the complete Home/data integration phase, so unimplemented navigation destinations are not exposed through a new partial product page.

### Home sections and data

The user subsequently requested hidden scrollbars for both Home and NowPlayingQueue. Their `data-scrollbar="hidden"` attributes opt into the shared theme override (`scrollbar-width: none` and the WebKit equivalent). This hides only the visual scrollbars; native overflow, independent scrolling, and overscroll containment remain intact. Future Home route composition must preserve this preference. The following thin-scrollbar policy continues to apply to SideBar and other scrollable regions.

Scrollbar appearance now follows the inspected Figma `Scrollbar/Track` (`432:26862`) and `Scrollbar/Thumb` (`432:26863`): 6 px width, 3 px corner radius, a track using `Color/Border/Subtle` at 35% opacity, and a solid thumb bound to `Color/Scrollbar`. The new `--musify-color-scrollbar` token follows the Figma alias to the theme's subtle-border color. `theme/scrollbars.css`, imported by AppShell, owns these rules and preserves native scrolling and content-dependent thumb length. Chromium/WebKit use explicit scrollbar pseudo-elements without arrows, borders, or shadows; standard scrollbar properties provide the fallback for other engines. Home and NowPlayingQueue retain their separately requested hidden-scrollbar overrides. Selectors stay inside `[data-theme]`, keeping the unstyled authentication page outside this policy.

Home uses independent scrolling regions, as explicitly requested by the user. Set AppShell's `scrollMode="regions"` to constrain its main area instead of scrolling the entire page composition. The composition gives the discovery column its own `overflow: auto` and a definite available height for the queue. NowPlayingQueue caps itself at its container height and scrolls independently, preserving the cover and row sizes. Both regions contain overscroll so reaching one boundary does not move the other. The TopBar and PlayerBar remain outside these scrolling regions. Other page compositions may retain the default `scrollMode="page"`.

The Home presentation is prepared in four flat files under `components/home/`:

- `HomeHero.svelte` owns the verified introduction, Listen now action, Explore link, and weekly statistics layout. Its caller supplies formatted statistics, an implemented Explore destination, and the listening operation.
- `RecentSongs.svelte` receives tracks and a selection callback. Its title/subtitle props reflect the returned Figma component API. The caller decides the playback queue; the section makes no requests.
- `CollectionShelf.svelte` receives collection summaries and a selection callback. Its two variants reproduce Made for you and Return to your playlists, sharing the identical card structure rather than creating separate card, cover, heading, and subtitle files.
- `FeaturedPlaylist.svelte` receives a collection summary, accurate metadata, already-ranked tracks, and play/shuffle/track-selection callbacks. It does not choose the featured playlist or manufacture ranking and duration totals. Its 40 px controls extend the existing IconButton with `playlist-play` and `playlist-shuffle`; the latter uses `Color/Bg/Elevated`.

`server/home.ts` coordinates the existing history, statistics, mixes, and user-playlist endpoints concurrently through a request-specific typed API client. The route must authorize the user and supply that user's client and original string subject ID. Never convert a Zitadel subject to a JavaScript number. Personalized requests use `cache: 'no-store'`. API errors propagate through the same `unwrapApiResponse` helper used by existing endpoints; a failed request is not translated into zero statistics or empty collections.

The source shows ten recent tracks, six mixes, and three personal playlists. Named limits bound these initial Home shelves. These are presentation limits, not pagination policy for future library pages. Empty arrays remain truthful data; the components do not create an empty-state design. A page owner must handle unsupported empty/error states according to the design policy.

`data/home.ts` performs pure transformations using the generated API DTO types. It formats weekly statistics, checks numeric values, and adapts tracks/mixes/playlists to the small presentation contracts in `types/music.ts`. Images remain optional, caller-supplied URLs: this stage does not invent an artwork endpoint or serialize access tokens into image URLs. Plain cover surfaces are present in the inspected source; hidden decorative cover shapes are not rendered.

No module in this section owns authentication, global playback state, route registration, or notifications. The partial Home integration below supersedes the earlier preparation stage; unsupported actions remain inactive. The temporary verification harness is removed after checking SSR, source geometry, themes, and callbacks; sample music is never installed as production data.

The API snapshot has no featured-playlist designation and no per-playlist listening rank. The previous client selects the first user playlist and displays its first tracks. That behavior does not establish the semantics of Figma's “Most played in this playlist” heading. Keep the prepared section separate until its selection and ranking have a supported source. The snapshot also cannot provide a full playlist duration from one paginated subset; do not label a partial sum as the total.

## Partial Home integration

The user clarified that development must continue on the existing complete Home at port 5184, rather than on a separate stripped-down page. `routes/(app)/` groups public catalog pages and authenticated personal pages without changing their URLs. Its server layout permits anonymous visitors and disables shared caching; personal routes and mutations require their own session checks. Its Svelte layout owns the themed shell and one playback session. Authentication remains outside this group and outside the theme styles.

`(app)/+page.server.ts` loads the request-specific Home service and transforms DTOs into presentation data. Only display data is serialized; API credentials remain on the server. `(app)/+page.svelte` composes the verified sections and maps recent-song, Listen now, and mix selections to real queues. It owns the Home scroll region and queue placement. FeaturedPlaylist remains visible with illustrative data when the development launcher enables layout fixtures, including when other sections use real API data; its playback controls stay disabled. Production omits it until a supported selection/ranking source exists. No random playlist or fabricated total duration is substituted.

`player/session.svelte.ts` bridges the controller's snapshots into Svelte runes, restores and persists volume/mute preferences in browser storage, and owns browser event cleanup. Each persistent application layout creates its own instance and provides it through context. Browser audio is created only on mount; navigating outside the application group disposes it. Home and queue retain independent scrolling with hidden scrollbars. Authenticated product sessions start without a fabricated current track. The development fixture instead initializes a display-only queue and source progress/volume fallback so the complete reviewed layout remains visible when no stored volume preference exists.

The user's partial-delivery exception permits keeping unfinished controls visible with native disabled or `aria-disabled` semantics and without working hrefs. Profile, notifications, playlist navigation, and the Favorites destination remain inactive. Search navigation, favorite toggles, and Home playlist playback are connected as described below. No substitute routes or new disabled styles are added. Pause/mute labels and pressed attributes communicate the current audio state while the original icons remain until matching visual variants are verified. Loading and playback errors remain controller state; a custom visual treatment still requires design input. Normal server failures propagate through SvelteKit rather than becoming fake success data.

`server/artwork.ts` streams validated raster image responses from the existing track/playlist cover endpoints, forwarding credentials only server-side. The BFF requires authentication, validates size, rejects redirects/active document content, and returns `private, no-store` plus `nosniff`. API storage keys and access tokens never appear in browser image URLs. A mix uses its actual first track's cover because the API has no mix-cover endpoint. Shared `ui/CoverImage.svelte` hides a failed decorative image within the existing plain cover surface; it does not invent fallback artwork.

Compiled-server tests verify authenticated Home rendering, sample-data exclusion, private artwork and token forwarding. Headless Chrome verified hydration, recent/mix playback, pause, mute, disabled destinations, hidden scrollbars, missing-image fallback, and preservation of the complete preview using a simulated API and local HTTP Range audio. These checks do not validate the real API, gateway, or Zitadel deployment.

## Playback ownership and protocol

`player/controller.ts` is the abstract native audio base: it owns media events, stream cancellation, play/pause, seeking, volume, mute, and listening reports. `RemotePlaybackController` sends all queue selection, insertion, navigation, repeat and shuffle commands to the backend and applies authoritative snapshots. `PreviewPlaybackController` only displays fixture state; its transport methods never start audio or send commands. Create the appropriate concrete controller inside the browser lifecycle, subscribe to its immutable snapshots, and pass data and callbacks to the presentation components. Never export a mutable controller singleton or create an Audio element during SSR. The persistent authenticated layout owns the instance so navigation inside its route group does not restart playback.

`player/listen-tracker.ts` owns cumulative listening progress. It excludes discontinuities and interrupted playback, reports periodically and on pause/change/disposal, retains failed reports for a later flush, and keeps acknowledgements scoped to their original listen. The browser owner must call `flushListening()` on page hiding and unsubscribe/remove lifecycle handlers on unmount before `dispose()`. A returned `false` indicates a delivery failure; browser shutdown cannot guarantee network delivery. This module does not own playback controls or visual error states.

`data/playback.ts` validates the generated stream DTO and constructs the media URL with an encoded `t` query parameter. Despite the legacy `manifestUrl` field name, the backend serves a single AAC `.m4a` file with HTTP range support, not an HLS playlist. Native HTML audio matches this protocol; no HLS dependency is required. The media bytes flow directly from the gateway to the browser.

`GET /api/tracks/[id]/stream` obtains a short-lived stream ticket through the authenticated BFF. `PUT /api/listens/[id]/progress` validates a finite non-negative numeric duration and requires a matching Origin before forwarding cumulative progress. Both endpoints require a session, forward its access token only to the API, and return private, non-cacheable responses. The backend remains responsible for listen ownership and time caps. Only the scoped media ticket reaches the browser, never OIDC access/identity tokens. Treat media URLs as credentials and do not persist or log them.

Controller tests cover stale selections, instance isolation, queue termination, fresh repeat tickets, media failures, disposal, and accurate progress retries. Compiled-server smoke tests cover endpoint permissions, origin checks, validation, private caching, and authenticated forwarding using a simulated API. Headless Chrome also verified native playback, pause, seeking, volume, and disposal with a generated local WAV served through HTTP Range; this does not verify the real AAC gateway or its tickets. Real gateway range playback and existing Zitadel sessions remain unverified until the services are available. The development launcher now uses this same application route, with fixtures only for its explicit illustrative state. The user-approved partial Home exposes native playback semantics while missing pause, mute, loading, and error visuals remain pending; controller state does not authorize inventing those designs.

## Library actions on the existing Home

`server/library.ts` owns paginated API reads for favorites and playlist tracks. It collects every page in order, validates pagination, and fails instead of silently returning a partial result. Its named safety limit rejects collections exceeding 1,000 pages of 100 items. Favorite reads return IDs only; playlist reads use the existing pure track adapter. The authenticated BFF exposes `GET /api/likes`, `POST /api/likes/toggle`, and `GET /api/playlists/[id]/tracks`. Responses are private and non-cacheable. Mutations require the same Origin and a valid UUID; the API remains responsible for user and playlist authorization. Tokens stay on the server.

`player/library.ts` owns browser coordination for these actions separately from native audio. The per-layout `PlaybackSession` subscribes to its state and disposes reads when leaving the application. Both current-track hearts derive their pressed state from the same liked-ID collection. Controls stay disabled until the initial state is known and while a toggle is pending. Apply the server-returned boolean to the original track, even if playback changes meanwhile. A failed or lost toggle response triggers a fresh read, never an automatic mutation retry; an unsuccessful reconciliation leaves favorite state unknown and controls disabled.

Selecting a real personal playlist on Home loads its complete queue and starts playback. Selecting another playlist, recent track, mix, Listen now, or previous/next cancels an outstanding playlist read; late responses cannot replace the new queue. Empty playlists and failed reads preserve existing playback and retain a distinct controller error. Playlist detail navigation remains pending until its screen is inspected. No new pages or visual states are invented. Missing favorite, loading, empty, and error visuals remain design work; current buttons use native disabled semantics, accessible labels, and `aria-pressed`. Illustrative IDs cannot invoke these operations.

Focused tests cover full pagination, private credentials, later-page failures, duplicate-toggle locks, ambiguous mutation recovery, stale playlist reads, and empty playlists. Compiled-server smoke checks verify authentication, origin enforcement, UUID validation, response privacy, and forwarding using a simulated API. Headless Chrome verified both hearts stay synchronized, pending toggles disable both controls, and a two-page playlist produces its complete queue. It also verified that the same development Home preserves both themes and hidden scrollbars without fixture API calls. This phase's browser check verified queue binding, not actual media delivery; real API, AAC gateway, and Zitadel verification remains pending.

## Song search and persistent navigation

`routes/(app)/search/` implements the inspected Search - AllSongs screen, not the mixed-result Search screen. The existing TopBar receives a separate search availability flag and delegates submission to its caller. The persistent layout uses SvelteKit navigation instead of a document reload so its Audio instance, queue, volume, and favorites survive moving between Home and Search. Home links preserve the selected theme. Search uses Figma's active Explore entry; Explore itself remains an unavailable destination. The tablet Search link is enabled, but a dedicated responsive Search design has not been inspected and no new breakpoint layout is invented.

`server/search.ts` validates query/page parameters and requests 24 songs through the existing `/tracks` API. Its results wrap each track under `item.track`; treat this contract distinctly from history or playlist responses. It adapts those tracks through `data/home.ts`, preserves API failures, and rejects invalid pagination or display data. `GET /api/search` requires a session and returns private, non-cacheable display data without credentials. The original `/api/tracks` passthrough contract remains unchanged.

`data/search.ts` validates the browser's paginated response. The Search route owns its local appended pages, scroll observer, cancellation, and cleanup. Reaching the end loads the next page into the same verified card grid without adding an undesigned pagination toolbar. The heading uses the API's total; selecting a song queues the currently loaded results, not an invented complete-catalog queue. A new query resets the list and invalidates outstanding reads. Failed subsequent reads stop automatic loading and retain an error flag; a custom retry/loading/error presentation remains pending design. Empty results show the truthful zero count and no cards, without an invented empty-state illustration.

`components/catalog/SongResults.svelte` owns the verified four-column desktop grid and 88 px song cards. It receives tracks and selection callbacks and reuses CoverImage. Search category pills remain local to this route until another consumer justifies extraction. Songs is active; All, Albums, Playlists, and Users remain visible and disabled until their screens and contracts are integrated. No album or user result is synthesized from track data. The shared layout supplies the current user's playlists for Search's SideBar, and each playlist entry links to its existing detail route.

The development fixture contains the exact 24 source songs, filters by title, and has no artwork or sample audio. Unknown sample durations stay zero. It never calls protected endpoints. Authenticated searches always use API data; production does not fall back to these samples. Browser checks at 1920 × 1080 verified 389 × 88 px cards at the source positions in both themes, navigation, and no fixture API calls. Authenticated simulated-service checks verified native HTTP Range playback surviving Home/Search navigation, next-page loading, result playback, changed queries, and empty results. Real API, AAC gateway, and Zitadel verification remains pending.

## When to create another file

The development launcher on port 5184 now serves the SvelteKit application itself. `isLayoutPreviewEnabled()` requires both framework development mode and the explicit server flag. Layout/page loaders return fresh illustrative data only without an actual session; they do not create credentials or populate authenticated locals. With a session, the same Home uses real API data. API endpoints retain their normal authentication/origin checks. The illustrative featured section remains visible during development until its contract exists. Production ignores the flag, which is covered by the compiled-server smoke test. The former standalone `scripts/layout-preview/` page was removed to prevent two UI implementations from diverging.

Create a file when it provides at least one concrete benefit:

- A separate responsibility becomes easier to understand.
- Two or more consumers need the same behavior or contract.
- A substantial section has its own input and interaction boundary.
- A complex operation becomes meaningfully testable without rendering a whole page.
- A browser/server boundary must be enforced.

Keep the code together when separation only introduces forwarding functions, one-line modules, or several files that must always be read together. File length is a review signal, not a fixed extraction threshold.

Before adding a file, identify its owner, consumers, dependencies, and what responsibility it removes from an existing file. If those answers are unclear, keep the implementation local until the boundary becomes real.

## Verification and evolution

Tests mirror meaningful behavior and risk, not every file. Keep the existing focused tests in `tests/`; add tests for permissions, request isolation, transformations with edge cases, and meaningful regressions. UI verification must use the actual design and real assets.

Apply this structure incrementally as verified features are implemented. Do not reorganize working modules to make the directory tree look more elaborate. Update this guide when a justified boundary changes; avoid maintaining competing architecture descriptions in multiple documents.

## Favorites page

`routes/(app)/liked/` loads every existing `/likes` page through `server/library.ts`, then composes the verified Favorites header and `components/catalog/SongTable.svelte`. The route owns local title/artist filtering and collection totals; filtering never changes the complete collection count or duration. The table owns presentation and communicates selection/removal through callbacks. Shared Button and SearchField variants preserve their existing defaults.

Playback uses the persistent layout session. Removing a favorite uses the existing toggle operation and its returned boolean, without changing the current audio or queue. Membership changes invalidate the page's named dependency so newly added favorites can appear. Unknown membership and pending mutations disable removal; illustrative IDs cannot invoke API operations.

Album and Added cells remain blank because `/likes` exposes neither an album association nor a favorite timestamp. Track `createdAt` must not populate Added. These capabilities remain pending; frontend work must not expand the backend contract. Empty collections retain the designed table without inventing an empty-state illustration.

## New-song upload

`routes/(app)/upload/` coordinates the verified file-selection, review and local-editing views. `UploadDropZone`, `UploadReview` and `UploadEditor` live in the flat `components/upload/` directory and own presentation, native controls and callbacks. The route owns the selected draft and subscribes to an instance of `upload/controller.ts`. The controller owns files, draft metadata, object URLs, cancellation and sequential upload state; disposal aborts requests and revokes object URLs. Shared route-heading context belongs in `types/layout.ts`, separate from playback state.

`data/upload.ts` contains pure format, byte-count, genre, metadata and reservation validation. `server/upload.ts` adapts the existing API contracts. The authenticated, same-origin `api/uploads/[operation]` endpoint permits only reservation and creation confirmation; it never forwards arbitrary API paths. Access tokens stay on the server. Available genres come from `/genres/available`, including incompatible combinations; unsupported names are rejected.

For each ready draft, the browser requests a reservation with exact audio and picture sizes, uploads both original files directly to the returned storage URLs with `credentials: 'omit'`, and confirms creation through `POST /tracks`. The BFF does not buffer audio. Storage must allow the application's origin, PUT, Content-Type and any headers required by its signature. Backend quotas and URL lifetime remain authoritative; do not copy configurable backend defaults into client limits.

Only the local, uncreated draft can be edited. Successfully created tracks cannot be edited or deleted through this list. Uploaded means creation was acknowledged; asynchronous processing may still be pending. A failed transfer or uncertain confirmation stops the batch and is never automatically retried, because creation has no confirmed idempotency contract. Failed drafts expose their diagnostic through native title/accessible text and cannot be resubmitted automatically. Reconciliation and a designed retry/error interface remain pending.

The genre picker uses a native select in Figma's existing Add slot because no expanded picker design was supplied. Explicit content is represented by a native switch with its checked state exposed through ARIA and its Yes/No title; only the source's off appearance is grounded. No custom on appearance, error screen, drag-over decoration, progress percentage or mobile layout is invented. Illustrative mode can review local files but cannot reserve storage or create tracks; it does not fabricate available genres or upload success.

## Uploaded music and creator songs

`routes/(app)/music/` composes the authenticated management view, owns its local search/status filters, and passes typed songs to `ManagedSongTable`. This table owns the inspected columns and badges, while the route decides which completed songs form the playback queue. Pending, processing, failed and illustrative songs never request playback. The persistent layout owns the existing `PlaybackSession`, so navigation to Upload or another screen does not recreate the audio controller.

`server/music.ts` coordinates complete pagination through the existing collector and the `/tracks/users/{userId}` contract. That endpoint lists `UserHasTracks` associations, not exclusively uploaded songs: filter by the exact string `ownerUserId` before adapting records. Never convert subject IDs to JavaScript numbers. API requests use request-specific credentials and `no-store`; route data contains no tokens. Invalid metadata or failed later pages fail explicitly rather than publishing a partial or fabricated catalog.

`data/music.ts` adapts processing metadata and maps Pending → Queued, Completed → Processed, and Failed → Errors. Processing remains distinct and uses plain text until its badge is designed. The native status select uses actual API values; no custom expanded picker is invented. Album association is absent from the current DTO and stays blank. The Edit control remains inactive because existing-song editing is not implemented. Delete has an implemented asynchronous backend handler, but its frontend interaction remains a separate design task.

`routes/(app)/user/[id]/songs/` resolves the actual creator with `/users/{id}`, reuses `SongResults`, and lists only that creator's completed owned songs. It is available directly while the profile screen and both navigation directions remain pending. The existing Back to profile slot stays visible and inactive. A real creator ID is validated against the backend's positive Int64 range before requests. `music-layout-fixture.ts` contains display-only Figma samples for both views, isolated behind the existing development-only preview flag.

## Library and playlist management

Track deferred capabilities and their delivery conditions in [pending-work.md](pending-work.md). The presence of an API contract is distinct from an implemented frontend interaction or real-service verification.

`routes/(app)/library/` loads the authenticated user's complete playlist collection. `routes/(app)/playlists/[id]/` loads metadata, every track page, and ownership separately. `components/playlists/PlaylistGallery.svelte` renders Figma's cards; the detail route reuses `SongTable`, `SearchField`, `CoverImage`, and `Button`. The route owns local title/artist filtering and playback selection through the persistent layout session. Unknown album and playlist-added dates remain blank.

`data/playlists.ts` validates and transforms external metadata without side effects. It serializes cover-proxy URLs rather than private object keys. `server/playlists.ts` owns collection pagination, accurate song counts, metadata mutations, and cover reservations. Count reads use the tracks endpoint's `totalItemCount`, with at most five requests in flight; `coverTrackIds` is not the song count. Subject IDs stay strings. Ownership is established by membership in the authenticated user's complete personal collection, because the current playlist DTO does not expose an owner ID. Public visibility alone never grants edit permission. The backend remains the final authorization authority.

The narrow BFF endpoints are `GET/POST /api/playlists`, `PUT/DELETE /api/playlists/[id]`, and `POST /api/playlists/upload-picture`. They require authentication; mutations also require the application's origin. They rebuild supported request fields and return private, non-cacheable responses. The collection GET exposes only the current user's playlist IDs for reconciling an uncertain deletion. No caller-supplied user ID, storage bucket, or arbitrary upstream path is forwarded. Tokens stay server-side.

`components/playlists/PlaylistEditor.svelte` owns native form controls, local cover preview, validity, and submission locking. `playlists/save.ts` owns the browser save sequence. Optional JPEG/PNG covers, limited to the source's 10 MB, are reserved with exact byte size and uploaded directly before metadata confirmation. `upload/storage.ts` is shared with new-song upload and omits credentials from signed storage transfers. Backend quotas and expiration remain authoritative. A lost mutation confirmation is treated as uncertain and is never retried automatically; users must refresh before another attempt.

Names are required and limited to 50 characters; descriptions are limited to 256 characters. The current backend ignores empty description updates, so clearing an existing description is rejected rather than reported as saved. Omitting a replacement cover preserves the existing cover. New playlists may be created without a cover or songs. Library and SideBar share the `app:playlists` invalidation dependency so acknowledged changes refresh their metadata.

Creation follows the inspected modal. The user authorized reusing it for metadata editing: Edit opens the same layout with the name, description, visibility, and existing cover prefilled. Save changes uses PUT on the original playlist. Both preview and real sessions can inspect the editor; only owners with a real session can save. Native validity diagnostics appear after submitting controls have been re-enabled, and field changes clear recoverable validity errors.

The existing Remove control uses `playlists/membership.ts` for browser mutation and reconciliation. Its dedicated DELETE endpoint delegates to `server/playlists.ts`, which validates both IDs and checks the complete personal collection before calling the backend. HTTP 204 is a successful empty response; the JSON response helper must not be used for it. A lost confirmation, upstream failure, or missing membership triggers one authoritative collection read, never another DELETE. Unavailable reconciliation locks removal until refresh. The route serializes mutations, refreshes `app:playlists`, and retains the existing audio and queue; removing membership does not delete the song or replace current playback. Navigation closes idle editors and is blocked during a pending mutation to prevent stale form data from changing another playlist.

Playlist deletion uses the inspected Library confirmation dialog from the playlist detail action. The server verifies ownership before DELETE. A missing or failed confirmation triggers one authoritative collection read, never another DELETE; unavailable reconciliation locks deletion until refresh. Success returns to Library and refreshes its shared `app:playlists` data. Addition remains inactive because the inspected dark/light Library, Music, and CreatedSongs pages do not contain a song-selection/addition flow. The API summary describes adding the user's own tracks; its current handler checks playlist ownership and track existence but does not itself check the added track's owner. Keep the documented own-track restriction when a designed frontend flow becomes available; this frontend work does not change backend permissions.

The explicit development preview retains the four source Library cards and the seven source songs in Late night drive. Other illustrative playlists do not receive fabricated song lists. The preview can inspect creation/editing forms and local input but cannot create, save, remove, or play illustrative IDs. Authenticated sessions always use API data. Real API, storage, and Zitadel verification remains pending; unit and compiled-server tests use simulated services.

## Discovery, albums and profiles

The shared application layout owns navigation, theme, authenticated identity and persistent playback. It composes Explore, Albums, profile and Search routes without creating another shell or player. TopBar separates profile availability from the inactive notification action. Route-specific generated types are imported through package subpaths: `#route-types/(app)/explore` resolves to that route's generated `$types.d.ts`. The wildcard declaration lives in package.json, works with TypeScript and SvelteKit, and avoids deprecated Vite aliases or weaker duplicated route types. Never edit generated type files.

`server/explore.ts` validates populated genre responses and preserves their order. Explore renders only the inspected heading and wrapping pills, and links supported genres to the existing Songs search. `server/search.ts` owns validated song queries, genre filters and pagination. Each search track carries a playback-availability flag; SongResults disables unprocessed rows and the route filters the queue before playback. `server/discovery-search.ts` coordinates mixed results. It uses the real album-title and username filters and performs bounded full pagination plus local public-playlist name matching because the global playlist endpoint has no name filter. It never exposes private playlist metadata. The inspected All summary limits are eight songs and three results per other section; Songs keeps incremental pagination. A category without an inspected screen stays inactive.

`data/albums.ts` validates album summaries and maps artwork gateway URLs. `server/albums.ts` collects all owned album pages, verifies returned ownership, reserves covers and creates albums with selected completed owned tracks. `components/albums/AlbumGallery.svelte` presents source cards and the creation link; it does not invent detail navigation. `AlbumSongTable.svelte` presents the new-album draft selection controls, while the creation route owns local title/description/file/query/selection state. Keep these draft controls separate from backend membership operations on existing albums.

`albums/save.ts` coordinates browser reservation, direct PUT and confirmation. Covers use the shared exact-size validation and credential-free storage transfer with signed headers. The backend requires a cover, limits titles to 200 characters and descriptions to 256. Validate ownership and completion before creation, then add songs sequentially in the selected order. Creation and additions are separate backend operations, not an atomic transaction. The server reports the known album ID and any unconfirmed additions; the browser locks creation on partial or uncertain outcomes rather than sending another POST. No automatic mutation retry, silent rollback or duplicate creation is introduced.

`server/profile.ts` validates positive Int64 subject IDs, resolves the actual public profile and coordinates public playlists, completed owned songs and owned albums. Another user's collection requests use onlyPublic and filter visibility again before membership/count reads; viewing a profile never grants edit permission. Counts and following status come from the profile response. The route action expresses a desired follow state with POST or DELETE, rejects self-follow, requires authentication and the application's origin, and refreshes the profile after acknowledgement. The browser locks the button while submitting. Native action diagnostics remain until corresponding designed states exist.

`server/discovery-layout-fixture.ts` contains the source content for the new galleries/profile/Search overview. Fixtures are limited to the existing development-only preview mode and never become real-service fallbacks. Missing role, follower-count, artist, owner and ranking metadata remain blank or omitted in real results. Keep the complete deferred-capability register in pending-work.md instead of adding empty feature scaffolds.

Run `npm run test:discovery` for the compiled authenticated-server checks. The same script optionally runs Chrome when DISCOVERY_BROWSER_CHECK=true and explicit Playwright module/Chrome executable paths are provided. Neither an installed browser nor a machine-specific runtime path is required for its default server checks. The storage simulator supplies CORS; real CORS, signatures, quotas, asynchronous processing and OIDC remain independent delivery gates.

## Collection refactoring boundaries

SongTable owns its collection-specific row, column, hover and scroll styles. Routes own their collection query and queue selection and select the table's explicit presentation/toolbar props; they must not target its private selectors. TrackIdentity owns the shared artwork/title/artist fragment, and data/tracks.ts owns reusable track conversion and duration formatting.

MusicContextMenu and AlbumCard own their respective context-target adaptation, geometry, submenu state, dismissal and focus restoration. The generic `utils/menu-navigation.ts` helper provides arrow and Home/End navigation for enabled items in the active menu; the menu components retain their own submenu and Escape behavior. Keep value selectors in Dropdown separate from action menus. MusicContextMenu's DOM data-attribute adapter remains a migration boundary; action callbacks use typed music-interaction contracts. The persistent layout owns playback and creates a fresh PlaylistMutationCoordinator with reactive state per layout instance. Menu and playlist detail share its pending/uncertain locks across navigation; no personalized lock state lives in a module singleton.

Global styles have one entry in theme/global.css. Designed focus/cursor behavior is scoped to AppShell; native authentication stays outside that scope. Theme navigation helpers preserve route queries and fragments. Home and the independent queue opt into the shared hidden-scrollbar policy while retaining native overflow scrolling. AlbumTrackSelection owns compact draft selection presentation; the route owns the selected IDs, metadata and album creation operation.

On desktop, AppShell owns the fixed Surface panel, full-width top bar with Brand, full-height sidebar, player and independent queue. Each designed route marks its outer content element with `data-page-content`. The shared content-panels stylesheet gives that element the panel's padding and native scrolling; the document and shell do not scroll. Keep the route element as the scroll owner so Search's intersection observer continues to load results against the correct root. Tables grow with their rows and do not introduce another vertical scroll region. Mobile and tablet retain their existing presentation.

The panel supplies component presentation variables for raised cards and controls and transparent inner sections. Components keep their own selectors and fall back to the original theme tokens outside the desktop panel. These overrides reuse existing Surface and Raised tokens without changing authentication pages, overlays or the full-screen Now Playing layout.

### Remote playback controls

The audio device owns progress and completion reports. Authenticated sibling tabs control that device through typed HTTP commands and observe snapshots through the SignalR-to-SSE relay. Shared play/pause state drives controls in every route, while the native audio element only runs on the active device. Explicit device transfer uses the `DevicePicker` popover on the player's device button and the `Transfer` command; see [playback-queue.md](playback-queue.md#play-on-other-devices). Persisted position revisions recover same-entry seeks/restarts independently of the initiating command response; settings and ordinary progress leave native audio uninterrupted. Queue presentation carries occurrence IDs separately from track IDs. The existing Clear control and queue context-menu actions operate on these occurrence IDs.

Anonymous playback uses a separate single-track controller with an always-empty queue. The shared player snapshot exposes `currentTrack` independently from queue entries, so the same player UI can display an anonymous song without inventing a queue. Only authenticated playback creates the remote queue and synchronization connection. See [playback-queue.md](playback-queue.md#anonymous-single-track-listening) for route, stream-limit and identity-transition behavior.
