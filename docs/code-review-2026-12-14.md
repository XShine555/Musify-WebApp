# WebApp code review (2026-12-14)

Static review of `WebApp/src` (about 36,000 lines, not counting the generated schema). No code was changed. Paths are relative to `WebApp/src`.

Priorities: **P1** = bug or real risk · **P2** = duplication or misplaced responsibility with high cost · **P3** = cleanup or readability.

---

## 1. Bugs and risks (P1)

| #    | Where                                                             | Problem                                                                                                                                                                                                                                                                                                                         | Proposal                                                                                                                             |
| ---- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1.1  | `lib/components/ui/Dropdown.svelte` (`.trigger`)                  | The default trigger has `outline: none` and only the `inline-trigger` variant defines `:focus-visible`. With a keyboard, focus is **invisible** in every select.                                                                                                                                                                | Move the `:focus-visible` rule to `.trigger` in general.                                                                             |
| 1.2  | `package.json` `imports`                                          | `"#lib": "./src/lib/index.js"`, but the file is `index.ts` (and only contains the scaffold comment). The alias is broken.                                                                                                                                                                                                       | Delete `lib/index.ts` and the `#lib` entry.                                                                                          |
| 1.3  | `eslint.config.js` + `tsconfig.json`                              | Only `tseslint.configs.base` is used, without `no-unused-vars`, and tsconfig has no `noUnusedLocals`. Nobody is warned about dead imports: `lib/data/home.ts` imports `formatTrackDuration` and `toCatalogTrack` and does not use them. `'static/'` appears twice in `globalIgnores`.                                           | Enable `@typescript-eslint/no-unused-vars` (or `noUnusedLocals`/`noUnusedParameters`) and remove the duplicate ignore.               |
| 1.4  | `lib/components/upload/UploadSongRow.svelte:189`                  | `:global(.remove-icon) { ... }` sits at the root of `<style>`, without scope, so it affects **any** `.remove-icon` in the app (SongTable uses that class too).                                                                                                                                                                  | `.icon-action :global(.remove-icon)`.                                                                                                |
| 1.5  | `hooks.ts` (`reroute`)                                            | Hand-written, case-insensitive route list. `admin/*`, `mixes`, `notifications`, `now-playing`, `api/admin/*`, `api/notifications/*`, `api/music`, `api/playback/*` and more are missing. Behavior is inconsistent (`/Music` works and `/Admin` returns 404) and silently drifts.                                                | Decide: remove the function, or generalize it (lowercase every segment that is not a parameter) with a test that walks `src/routes`. |
| 1.6  | `lib/server/oidc.ts` `requestRefreshedSession`                    | `catch { return null; }` swallows any error (network, configuration, Zitadel down) and ends the session without a log. AGENTS.md: "Never catch only to ignore".                                                                                                                                                                 | Log a `Warning` (without tokens) and tell an `invalid_grant` apart from a transient failure.                                         |
| 1.7  | `routes/(app)/+layout.svelte:500`, `admin/songs/+page.svelte:207` | `new AbortController().signal` is passed: a signal that is never aborted, so the request is not cancelled on unmount.                                                                                                                                                                                                           | Use a component-owned controller and abort it in cleanup.                                                                            |
| 1.8  | Spanish messages                                                  | `lib/server/api-client.ts`, `artwork.ts`, `config.ts`, `oidc.ts`, `routes/api/listens/[id]/progress`, `routes/auth/*`, `routes/(app)/+page.server.ts` (the Home data message) and **UI text** in `AlbumCard.svelte:316-319` (the success and failure messages). The rest of the UI is English, so users see a mix of languages. | Unify in English.                                                                                                                    |
| 1.9  | `lib/components/ui/SwitchField.svelte`                            | The label is a `<p>`: clicking the text does not toggle the switch. It only has `aria-label`.                                                                                                                                                                                                                                   | Wrap in `<label>` or use `aria-labelledby` and make the text clickable.                                                              |
| 1.10 | `docs/pending-work.md`                                            | It says administration is read-only and that saving and deleting are inactive, but `lib/admin/changes.ts`, `server/admin.ts` (`changeAdmin*`, `deleteAdminResource`) and the pages already save and delete. The documentation is out of date.                                                                                   | Update the table.                                                                                                                    |

---

## 2. High-cost duplication (P2)

### 2.1 BFF endpoint boilerplate (`routes/api/**`)

Measured counts:

- `request.headers.get('origin') !== url.origin`: **27** times.
- `'Cache-Control': 'private, no-store'`: **48**.
- `await request.json()` / `readJsonBody`: **21**. A local `readJsonBody` exists in three files.
- `status >= 400 && status <= 599 ? status : 502`: **11**, across routes and `lib/server`.
- `if (!locals.user) error(401, ...)` in almost every endpoint.

**Proposal:** a `lib/server/endpoint.ts` with `requireMutation(event)`, which returns the user and client after checking 401 and origin; `readJsonBody(request, message)`, `privateJson(data)`, `noContent()` and `toUpstreamStatus(status)`. The origin check could also run once in `hooks.server.ts` for every unsafe method under `/api/`.

### 2.2 Repeated validators

- UUID: regex copied **5** times (`data/upload.ts`, `data/playback.ts`, `server/notifications.ts`, `server/admin.ts`, `routes/api/likes/toggle`). On top of that it is named `isUploadIntentId` and used **54** times for playlist, album or track ids, which have nothing to do with uploads.
  → `lib/data/ids.ts` with `isUuid()` / `isApiUserId()`.
- User id `/^[1-9]\d{0,18}$/` + `BigInt(...) > 9223372036854775807n`: **7** times (`server/profile.ts`, `discovery-search.ts`, `user-search.ts`, `music.ts`, `tracks.ts`, `admin.ts`).
- `MAX_API_PAGE_NUMBER = 2147483647` in 3 files. `readSearchParameters` (`server/search.ts`) duplicates `readPageNumber` (`server/pagination.ts`).
- `isNonnegativeInteger` is identical in `server/search.ts` and `server/user-search.ts`. The pagination validation (`hasNextPage`, `hasPreviousPage`, `totalItemCount`) is also copied in both.
- `isRecord` is in 4 files and `isCatalogTrack` in 2 (`data/search.ts`, `player/library.ts`), almost the same.
- `AUDIO_STATUSES` is in `data/music.ts` (twice: the constant and another literal list in `toManagedTrack`) and again in `server/music.ts`.
- `type ApiClient = ReturnType<typeof createTypedApiClient>` is redeclared in **12** modules. → Export it once from `api-client.ts`.

### 2.3 Hand-built cover URLs

`/api/{kind}/{id}/cover?size=...` appears **13** times (`data/home.ts` x2, `data/tracks.ts`, `data/playlists.ts`, `data/albums.ts`, `data/admin.ts` `toAdminCoverSrc`, `data/artwork.ts`, `player/remote-playback-controller.ts`...). Some use a template literal and others concatenation.
→ One `coverPath(kind, id, size)` function in `data/artwork.ts`. `ArtworkSize` and `ALLOWED_SIZES` (`server/artwork.ts`) should come from the same `as const` constant.

### 2.4 Triplicated cover reservation

`reserveAlbumCover` (`server/albums.ts`), `reserveTrackPicture` (`server/tracks.ts`) and `reservePlaylistCover` (`server/playlists.ts`) do the same thing: validate `{fileType, contentType, expectedSizeBytes}`, call the endpoint and validate `intentId`, `contentType`, `expiresInSeconds` and an http(s) URL without credentials or hash. Each has a different variant and the album one is the weakest: it casts without checking types and does not compare the extension.
→ Shared `readCoverReservationRequest()` + `parseCoverReservation()`. The upload URL check is also repeated in `data/upload.ts`.

### 2.5 Resource kind to route segment mapping, in 4 places

`lib/admin/changes.ts` `toRouteKind`, `lib/admin/collections.ts` (`${kind}s`, a different technique), `server/admin.ts` `readRouteResourceKind` (the inverse) and `data/admin.ts` `toAdminCoverSrc`.
→ One table in `types/admin.ts` or `data/admin.ts`.

### 2.6 `server/admin.ts` (746 lines)

- 15 almost identical functions: `loadAdminXPage`, `pageAdminXFixture` and `loadAdminX` for five lists. They can be replaced by a generic `loadAdminList(source, query, { fixture, api })`.
- It mixes reads, mutations and fixture pagination. → Split out `admin-mutations.ts`.
- `readAdminCollectionId` is used to validate **song** ids (`readTrackIds`, `readAdminResource`), so the name misleads. → `readUuid`.
- `USER_ID_PATTERN` (text ids) exists only because fixtures use non-numeric ids: the fixture shapes the real validation.
- `AdminAccess.user: unknown`.

### 2.7 `routes/(app)/+layout.svelte` (810 lines, "god component")

Today it does all of this:

1. Mount playback and notifications with polling.
2. About **170 lines of link arrays** (app, admin, bottom bar, admin bottom bar, back-to-app).
3. **~100 lines** of context menu action dispatch (`runContextMenuAction`). The condition `!data.isIllustrative && item.track.playbackAvailable !== false` is repeated 3 times.
4. The full flow of deleting a playlist, removing a song from a playlist and adding to a playlist. The last one with an inline `fetch` that sends `trackIds`.
5. Writing the sidebar cookie by hand (magic `max-age=31536000`).

More problems in the same file:

- 15 `const x = $derived(routeMetadata.x)` aliases that add nothing.
- `isLiked` and `likePending` copied between the queue and `PlayerBar`.
- Props that are always constants: `searchPending={false}`, `profilePending={false}`, `pendingActions`.
- Login redirect with `window.location.assign('/auth/login?returnTo=...')` without `resolveHref`, while the server uses `/auth?returnTo=...` (`server/api.ts`). Two different URLs for the same thing.

**Proposal:**

- Navigation arrays → `lib/layout/navigation.ts`, which already computes `routeMetadata`.
- Playback and menu actions → a `MusicCommands` class in `lib/player/` or `lib/collections/`, receiving `PlaybackSession`, `isIllustrative` and the login function.
- Deleting and removing a song → see 2.8.
- Sidebar cookie → helper next to `SIDEBAR_COOKIE`.

### 2.8 Playlist flows duplicated between the layout and `PlaylistView`

`deletePlaylist`, `removePlaylistSong` and the `busy/uncertain/errorMessage` state of `PlaylistDeletionConfirmation` are implemented twice (`+layout.svelte` and `components/playlists/PlaylistView.svelte`).
→ A `PlaylistDeletionFlow` / `PlaylistTrackRemovalFlow` class in `lib/playlists/` built on `PlaylistMutationCoordinator`.

### 2.9 Duplicated context menu: `AlbumCard.svelte` (685 lines)

`AlbumCard` reimplements the whole context menu of `collections/MusicContextMenu.svelte`: positioning with a left or right submenu, closing on pointerdown, focusin, Escape and resize, opening the submenu with a 120 ms timer and arrow key navigation. It also calls `fetch` directly and has Spanish texts.
→ Let `MusicContextMenu` accept `{ kind: 'album' }`, or extract a `ContextMenuSurface` with the positioning and dismissal. `AlbumCard` should end up at about 150 lines of presentation.
Bonus: the `AlbumCard` type (`data/albums.ts`) and the `AlbumCard` component share a name, which forces `import type { AlbumCard as Album }`. → Rename the type to `AlbumSummary`.

### 2.10 Modals: three implementations

- `ui/EditDialog.svelte` and `ui/AlertModal.svelte` copy `FOCUSABLE_SELECTOR`, the Tab trap, the initial focus with `restoreFocus`, the backdrop and the box styles.
- `playlists/PlaylistEditor.svelte` uses a native `<dialog>` with `showModal()` (another technique), a fixed id `playlist-editor-heading` instead of `$props.id()`, does not reuse `TextField`/`SwitchField`/`CoverField` and reimplements the preview with `URL.createObjectURL`, which already exists in `utils/object-url-preview.svelte.ts`. `docs/architecture.md` says `EditDialog` is the shared shell.
- The z-indexes are magic: 20000, 20001, 10000, 1000, 100 and 90.

→ Move everything to `<dialog>` + `showModal()`, which gives the top layer and inert focus out of the box and removes the manual trap and the z-indexes, or extract a `trapFocus` attachment and a `ModalFrame`. Define the z-indexes as tokens.

### 2.11 Errors with `window.alert`

`PlaylistEditor.svelte:71`, `PlaylistView.svelte:259,297` and `routes/(app)/upload/+page.svelte:76`. `AlertModal` already exists and the rest of the app uses inline messages or live regions.

### 2.12 Reimplemented infinite pagination

`routes/(app)/search/+page.svelte` (lines 225-345) writes twice, for songs and for users, the same logic as `utils/infinite-pages.svelte.ts`: AbortController, isLoading, hasError, dedupe... The users one does not even deduplicate.
There are also **three** page shapes: `ItemPage` (`totalItemCount`), `SearchPage`/`SearchUserPage` (`hasNextPage`) and `NotificationPage`. And `parseSearchPage` and `parseSearchUserPage` are the same code with a different field name.
→ Let `InfinitePages` accept `hasNextPage` and add a generic parser.

### 2.13 Administration pages

`admin/{songs,playlists,albums,users,activity-log}/+page.svelte` repeat the same structure: `UrlSearchText` + `Streamed` + `InfinitePages` + `showPage`. Songs, playlists and albums also repeat the deletion state (`deletedX`, `deletionReason`, `deleteAction`, `open/close/deleteX`) and `describeCover`.
→ A `createAdminList()` and an `AdminDeletion<T>` class.

### 2.14 Time formatting

`PlayerBar.svelte:104` `formatTime` and `now-playing/+page.svelte:57` `formatTime` are the same function, and `formatTrackDuration` already exists in `data/tracks.ts`. `CollectionHeader.svelte:62` also does its own `padStart`. There are also three different date formatters (`formatAddedDate`, `formatActivityDate` with `toLocaleDateString` on every call, and `describeAge`).

### 2.15 Two search debounces

`TopBar.svelte` (400 ms, its own `setTimeout`) and `utils/url-search-text.svelte.ts` (300 ms). → Reuse one with a shared constant.

---

## 3. Misplaced responsibilities (P2/P3)

- **Components that do IO** (the rules ask them only to report interactions): `music/SongEditDialog.svelte:111` and `music/CoauthorField.svelte:69` call `fetch` directly, like `admin/AdminCollectionSongs.svelte:98` and `albums/AlbumCard.svelte`. `ui/LoadError.svelte` calls `invalidateAll` and `ui/EmptyState.svelte` calls `goto`. → Move the calls to `lib/tracks/`, `lib/admin/` and `lib/playlists/`, and pass callbacks.
- **`ui/IconButton.svelte` knows specific pages:** it has the variants `playlist-play`, `playlist-shuffle`, `collection-play`, `collection-action` and a second `presentation` axis (`player-transport`, `player-target`) that overlaps with `variant`. A UI primitive should not know what a playlist is. → Variants by shape (`filled`, `circle`, `ghost`) plus size, and let each page adjust with custom properties.
- **Styles that cross components with `:global`:**
  - `routes/(app)/albums/create/+page.svelte:649` hides the shell player with `:global(.shell:has(.mobile-creation) .player)`. A page should not know the internal DOM of `AppShell`. → A `hidePlayer` prop or context.
  - `TopBar.svelte:221` (`.profile-menu`), `upload/+page.svelte:314` (`.page-header`) and `albums/+page.svelte:164` (`.empty-state`) target internal classes of children.
  - `PlayerBar.svelte:373-387` scales `svg path` with factors like `scale(1.224553, 1.150266)` to imitate the Figma size. It is fragile: if the icon changes, it breaks.
- **`global.css`** contains classes of specific components (`.music-context-menu-positioner`, `.cover-picker`). JS also reads `--musify-context-menu-gap` and `--musify-menu-viewport-gutter` with `getComputedStyle` in three components (`AlbumCard`, `MusicContextMenu`, `PlaylistPicker`). → Shared TS constants.
- **`AppShell.svelte`** imports all the global theme CSS (tokens, fonts, tables, motion). That is the root layout's responsibility, which already imports `global.css`.
- **`lib/data/sidebar.ts`** only contains cookie names and is not a domain transformation. **`types/layout.ts`** exports a `Symbol` (a value, not a type). **`types/auth.ts`** defines `Session` with tokens outside `server/`.
- **`lib/data/upload.ts`** owns `GENRES`, `isGenre` and `canAddGenre`, which search, music, admin and editing use, while `genre-display.ts` is separate. → `data/genres.ts`.
- **`lib/server/api.ts` versus `api-client.ts`:** the first re-exports `unwrapApiResponse` (a forwarding layer, forbidden by AGENTS.md). Some modules import from one and some from the other. `server/tracks.ts` creates **its own** `createClient` because "the OpenAPI snapshot does not include `/tracks/upload-picture`". → Regenerate the schema (`npm run gen:api`) and delete the type patch.
- **`server/authorization.ts`** builds the OIDC authorization URL. The name is confused with permissions. → Merge it into `oidc.ts`.
- **`env.ts`** declares every variable with `schema: (v) => v`, validating nothing, and the real validation is in `config.ts`. → Validate in the schema (http(s) URL, `SESSION_SECRET.length >= 32`).
- **`hooks.server.ts`:**
  - Creates the codec and computes the SHA-256 digest on **every request**. It can be memoized.
  - The refresh margin `+ 30` is a magic number.
  - 4 levels of nesting. → Extract `restoreSession(event)`.
- **`isDemoMode() && !locals.user`** appears **16** times, with different names (`isIllustrative`, `isAdminPreviewAvailable`...). → One `isIllustrativeRequest(locals)`.
- **`routes/(app)/+page.server.ts`:** the empty Home object is copied 3 times. → An `EMPTY_HOME` constant.

---

## 4. Player (`lib/player/`)

- `PlaybackController` declares 12 abstract methods. `AnonymousPlaybackController` and `PreviewPlaybackController` implement almost all of them as no-ops, which violates Liskov: the UI calls `next()` and nothing happens. → Separate the queue capability (`QueueControls`) from the audio one, or expose `supportsQueue`.
- The "reset audio" block (`pause`, `removeAttribute('src')`, `load`, `listens.begin(null)`) is repeated in `prepareEntries`, `playTrack` and `dispose`. → `resetAudio()`.
- `Number(previewDurationSeconds)` is redundant: `parseTrackStream` already guarantees a number.
- `PlaybackSession.mount(isIllustrative = false, fallbackVolume = 1, isAuthenticated = true)` uses three optional positional parameters (the rules ask for an options object). It also mixes controller creation, volume persistence in localStorage and visibility listeners. `normalizeVolume` duplicates the clamp of `setVolume`.
- `RemotePlaybackController.applySnapshot(snapshot, restore, restart, operation)` takes two positional booleans and is about 100 lines long. The `Checkpoint` command is built 4 times. → `sendCheckpoint(isPlaying)`.
- `RemoteQueue` takes three positional callbacks plus an options object. → Everything in one object.
- The cookie and storage keys use different formats: `musify_sidebar`, `musify-demo-session`, `musify:playback-...:v1`.

---

## 5. CSS

- **Rules repeated in almost every component:**
  - Focus ring `outline: var(--musify-focus-ring-width) solid ...; outline-offset: ...`: **35** times. → One global rule `:where([data-app-shell]) :focus-visible` and overrides only where it changes.
  - `font-family: var(--musify-font-family-dm-sans), sans-serif`: **22** times, although `global.css` already sets `font-family: inherit` on controls and `AppShell` sets it. → Remove them.
  - Disabled state `opacity: 0.6; cursor: not-allowed` 8 times, but `Dropdown` uses `0.4`. Inconsistent. → A `--musify-disabled-opacity` token.
  - Label style (`font-size-label`, `weight-medium`, `line-height-heading-small`) in `TextField`, `CoverField`, `Button` and `Avatar`. → A composite typography token or a class.
  - `text-overflow: ellipsis` (+ `overflow` + `white-space`) 35 times. → A `.musify-truncate` utility.
  - The local `.sr-only` in `UploadSongRow` duplicates the global `.musify-visually-hidden`.
- **`Button.svelte`:**
  - The `size="small"` variant has no CSS (used in `LoadError`) and `size="medium"` only changes the radius with secondary. → Remove or define it.
  - Each size repeats `min-height: var(--musify-button-min-height, ...)`. → Define a private variable per size and a single rule.
  - `transition-duration` without `transition-property` animates _everything_.
- **`IconButton.svelte`:**
  - `::before { content: none }` is redundant outside the container query.
  - Magic paddings `9px/7px` and `13px/11px`.
  - `:not([data-variant='play']):not([data-variant='playlist-play'])` is repeated.
  - The `button[data-variant='notification']` buttons get a transition and then it is cancelled.
- **`Dropdown.svelte`:**
  - `.dropdown[data-variant='music'] .option.selected` and its `:hover` repeat the same background as `.option.selected`. Two rules are redundant.
  - `is-open` and `inline-trigger` are applied to both the root and the trigger. → Use `.dropdown.is-open .trigger`.
  - The chevron transition is hard-coded (`160ms cubic-bezier(...)`) instead of motion tokens.
  - `isOpen = $derived(selectMenuOpen)` is a useless alias.
  - `in:menuTransition out:menuTransition` → `transition:menuTransition`.
- **`AlertModal.svelte`:** two consecutive `.icon {}` blocks.
- **`EmptyCover.svelte`:** the song icon is in a separate `{#if}` instead of the `icons` map. `35.7142857%` is magic and the color is repeated.
- **`CoverImage.svelte`:** the `$effect` with `src;` as a trick to force a dependency is confusing. → `{#key src}` or reset `hasFailed` by deriving from `src`. Also, two places do `{#if coverSrc}<CoverImage/>{:else}<EmptyCover/>{/if}` when `CoverImage` already handles it.
- **`SearchField.svelte`:** the `style` and `inputStyle` props receive inline CSS strings. The same string is passed in 3 places (`CollectionDetail`, `PlaylistView`, `liked/+page`). → A `size="small"` variant. `EmptyState` does the same with `style=` on `Button`.
- **Breakpoints:** `1024px` and `1025px` (40 + 13 uses) and `600px` (9) are consistent, but there are loose values without justification: 767, 800, 900, 1100 and 1440. Since container queries do not accept variables, document the scale in `component-tokens.css` and review the loose ones.
- There are about **447** literal `NNpx` values in components. Many are reasonable Figma sizes, but the repeated ones should be promoted to tokens (32px of the close button, 22/14px of the chip, 120px of the cover, 44px and 24px of the switch...).
- **Tokens:** `--musify-font-weight-*` lives in `component-tokens.css` and not in `tokens.css`. `skeleton.css` uses 8 `!important`; it is justified, but the reason should be documented.

---

## 6. TypeScript and readability (P3)

- **Inconsistent imports:** 147 end in `.ts` and 517 do not. `#lib/api/schema` against `#lib/api/schema` (10 against 5). The import order is mixed (`#lib` before `svelte` in `+layout.svelte` or `AlbumCard`). There are confusing renames: `requireMusicText as requireText`.
- **Unnecessary exports** (only used inside their own file): `fileExtension`, `isNotification`, `validateUserId`, `readAdminCollectionId`, `SESSION_TTL`, `loadAdminAlbumPage` and the five `pageAdmin*Fixture`, plus about twenty types.
- AGENTS.md violations:
  - Nested ternary in `utils/menu-transition.ts`.
  - Tuples in `data/device-name.ts` and `server/discovery-layout-fixture.ts`.
  - Positional booleans: `setFollowing(api, viewer, user, following)`, `loadOwnedPlaylists(api, userId, onlyPublic = false)`, `mount(...)`, `applySnapshot(...)`.
  - Unnamed numbers: 50/256/200 in the playlist, album and song validation; `pageSize: 100` and `pageSize: 3`; `3600`; `31536000`; the 3 px threshold in `RangeSlider`.
  - Missing units in names: `SESSION_TTL`, `CHUNK_SIZE`.
- **Inconsistent validation:** some parsers use narrowing with `in` and others `as Record<string, unknown>` or `as Partial<...>`. There are 34 `as X` casts. `isManagedTrack` copies the object (`{ ...value }`) only to type it. `album?.id` with optional chaining on parameters that are already non-optional.
- **Unnecessary reactivity:** `SvelteSet` and `SvelteURL` in `utils/infinite-pages.svelte.ts` and `SvelteURLSearchParams` in `search/+page.svelte` are used for local non-reactive variables (probably to satisfy a lint rule). → Plain `Set`, `URL` or `URLSearchParams`, with the rule configured.
- `InfinitePages.retry()` sets `hasError = false`, and `loadMore()` does it again.
- `createReachedTopScrollHandler` does not cancel its pending `requestAnimationFrame`.
- `toAlbumCard` accepts `trackCount` as `number | string` with four chained checks. The "count as string or number" pattern is repeated in `profile.ts`, `playlists.ts` and `toCount`. → `parseCount()`.
- `data/admin.ts`:
  - `AdminSongFilters.genre: string` with `''` as a sentinel, while the server uses `null` and converts with `?? ''`.
  - `contributors` stores derived data (owner + co-author names) next to `coAuthors`.
  - `isExplicit: false` always, but it is shown.
- `describeProcessingStatus` and `searchAdminUserOptions` do not declare a return type.
- `server/discovery-layout-fixture.ts` `createAlbumsLayoutFixture()` only returns `[]`. The music fixtures use genres that do not exist in `GENRES` ('Dream pop', 'Latin urban').

---

## 7. Unused code or assets

- `lib/index.ts` (scaffold) and the broken `#lib` alias (see 1.2).
- `lib/assets/icons/*.svg` (28 files) and `lib/assets/brand/symbol-*.svg` are not imported anywhere. According to their README they are design references. → Move them to `docs/design-references/` so they do not look like app assets.
- Dead imports in `lib/data/home.ts`.
- Always-constant props in `TopBar` (`searchPending`, `profilePending`, `pendingActions`) and `PlayerBar` (`pendingActions`).
- `coverPreview` (`ObjectUrlPreview`) in the songs, playlists and albums admin pages: they show the chosen cover, but that change is not sent. If the backend still does not support it, remove the picker or leave it inactive.

---

## 8. Components worth extracting or unifying

| Today                                                                                                                                  | Proposal                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Context menu in `AlbumCard` + `MusicContextMenu` + positioning in `PlaylistPicker`                                                     | `ContextMenuSurface` (position, submenu, dismissal)                                   |
| `EditDialog`, `AlertModal`, `PlaylistEditor` (native dialog)                                                                           | One `ModalFrame` on top of `<dialog>`                                                 |
| `SongTable`, `ManagedSongTable`, `AlbumSongTable`, `AdminDataTable`, `AlbumTrackSelection` (about 1200 lines, share `data-tables.css`) | Check whether one `SongTable` configurable by columns covers at least the first three |
| Navigation arrays in `+layout.svelte`                                                                                                  | `lib/layout/navigation.ts`                                                            |
| Manual pagination in `search/+page.svelte`                                                                                             | `InfinitePages`                                                                       |
| Deletion and editing state in the 3 admin pages                                                                                        | `AdminDeletion<T>` / `AdminEditor<T>`                                                 |
| Endpoint boilerplate                                                                                                                   | `lib/server/endpoint.ts`                                                              |
| Cover reservation x3                                                                                                                   | `lib/server/cover-upload.ts`                                                          |

---

## Suggested order

1. Quick P1s: 1.1 Dropdown focus, 1.2 alias, 1.3 unused-code lint, 1.4 unscoped `:global`, 1.8 language and 1.10 docs.
2. `lib/server/endpoint.ts` and the shared validators (2.1, 2.2). It is mechanical and removes a lot of code.
3. Split `+layout.svelte` (2.7) and unify the playlist flows (2.8).
4. `AlbumCard` context menu (2.9) and modals (2.10).
5. CSS cleanup (section 5) and TypeScript (section 6).

---

## Status (phases 1-7)

Written after phase 7. Items marked "spot-checked" were re-verified against the code in phase 7; the others are as reported by their phase.

| Section                           | Status            | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Bugs and risks                 | Done              | Spot-checked: dropdown focus ring, `#lib` alias fixed and `lib/index.ts` removed, `no-unused-vars` enabled, scoped `.remove-icon`, generalized `reroute` with a route test, OIDC refresh failure logged, no Spanish messages left, switch label wired, no never-aborted signals.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2. Duplication (2.1-2.15)         | Mostly done       | Done: `server/endpoint.ts`, `data/ids.ts`, `data/guards.ts`, `coverPath`, `server/cover-upload.ts`, `server/admin-mutations.ts`, `MusicCommands`, playlist flows, `AdminList`/`AdminDeletion`, debounce, shared dialog focus and context-menu helpers. Partial: modals still have two shells plus the native `<dialog>` of `PlaylistEditor` (no single `ModalFrame`); `AlbumCard` shares menu helpers but not one `ContextMenuSurface` component.                                                                                                                                                                                                                                                          |
| 3. Misplaced responsibilities     | Partially done    | Done: layout navigation/sidebar modules, endpoint helpers, IO moved out of most components. Not done: `PlayerBar` still scales icon paths to mimic Figma sizes; `env.ts` still declares identity schemas (validation stays in `config.ts`) - both need a design or contract decision.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 4. Player                         | Mostly done       | Done: `supportsQueue`, `resetAudio()`, options object for `PlaybackSession.mount`, `audio-preferences.ts`. Remaining storage-key naming differences (`musify_sidebar`, `musify-demo-session`, `musify:playback-...`) are intentional: renaming would drop users' stored state.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 5. CSS                            | Partially done    | Done: z-index, disabled-opacity and switch tokens, one `font-family` literal left. Not done: shared focus-ring rule (13 components still repeat it), `.musify-truncate` utility, breakpoint and literal-pixel token promotion - broad visual changes that need a Figma comparison, so they were not made behavior-preserving here.                                                                                                                                                                                                                                                                                                                                                                         |
| 6. TypeScript and readability     | Done (phase 7)    | One import rule (no `.ts`, explicit `.svelte`, `.svelte.ts`, `.css`) with a four-line imports map; import groups ordered and separated; unused exports removed; named types instead of tuples; named limits and page sizes; option objects instead of boolean parameters; `parseCount`; nullable admin filters; return types in `lib/data` and `lib/admin`; cancelable reached-top handler.                                                                                                                                                                                                                                                                                                                |
| 6. (not done in phase 7)          | Intentionally not | `?.` on elements of API arrays (`coauthor?.userId`, `album?.id`) stays: it guards against null items in wire data and removing it would turn a validation error into a `TypeError`. `as Partial<...>` casts in `data/playlists.ts`, `data/upload.ts`, `server/playlists.ts`, `server/session.ts` and `server/upload.ts` stay: their validators read many typed fields and narrowing each would add code, not remove risk. `toCount` in `data/admin.ts` stays: it accepts non-integers (durations, bytes), unlike `parseCount`. Fixture genres in `music-layout-fixture.ts` are display strings of a free-text `string[]` column, not `Genre` values. Return types of `lib/server` functions stay inferred. |
| 7. Dead code and assets           | Done (phase 7)    | Design-reference SVGs moved to `docs/design-references/`; unused `AuthorLink`, two unused types and `createAlbumsLayoutFixture` removed. `coverPreview` in the admin pages was handled in the admin phase.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 8. Components to extract or unify | Partially done    | Done: `lib/server/endpoint.ts`, `lib/server/cover-upload.ts`, `lib/layout/navigation.ts`, `InfinitePages` in search, `AdminDeletion`/`AdminList`; `LoadError` retries by default so callers no longer repeat `invalidateAll`. Not done: one configurable song table. `AlbumSongTable` and `AlbumTrackSelection` repeat the `TrackIdentity` markup but with different dimensions, so a merge would change layout; the other tables differ in columns and row behavior. Recommendation: keep them separate and only extend `TrackIdentity` with a density if the designs converge.                                                                                                                           |
