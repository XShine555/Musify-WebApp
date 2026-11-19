# WebApp improvement plan

Date: 2026-11-05

## Objective and scope

Unify repeated components, improve CSS ownership, separate responsibilities, and make the application easier to navigate and maintain. Preserve current visuals, routes, authentication, playback continuity, supported API operations, and development-only fixture safeguards.

This document records the initial source audit and the subsequent implementation and independent review. The inventory and findings describe the starting working tree; the implementation status below records the delivered changes and remaining proposals. The review covers routes/components, shared styles, browser controllers, BFF services, configuration, tests, scripts, and architecture documentation, with focused inspection of the largest and most coupled files. It does not certify design fidelity, real OIDC/API/storage integration, or the backend's business rules.

Existing local changes in CollectionShelf, PlaylistPicker, SongTable, and the application layout were included in the review and preserved. Reconcile those changes before starting a refactor of the same files.

Use [architecture.md](architecture.md) and [AGENTS.md](../AGENTS.md) as the architecture and conventions authorities. This document is an execution backlog, not a competing architecture specification.

## Diagnosis

The basic architecture is suitable: SvelteKit SSR/BFF, request-specific API clients, server-held credentials, pure data transformations, scoped Svelte styles, shared theme tokens, and a player instantiated per persistent layout. Keep these boundaries.

The main problem is inconsistent application of those boundaries as features grow. Shared components are reused, but callers frequently restyle their internal markup. Some visual components coordinate mutations, while the application layout coordinates navigation, playback, menu geometry, metadata reconstruction, and playlist mutations. Desktop and compact markup repeat the same domain interactions in several places.

The best investment is incremental extraction around existing responsibilities and explicit component contracts. Moving every style or type into another file would increase navigation cost without solving these problems.

### Inventory and baseline

| Measure                                       | Observed result                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Source inventory, excluding declaration files | 67 Svelte files, 99 TypeScript files, 5 CSS files                                               |
| Page routes / BFF endpoint files              | 16 / 27                                                                                         |
| Application layout                            | 1,099 lines; approximately 703 script lines                                                     |
| Album creation page                           | 930 lines; approximately 588 style lines                                                        |
| Playlist detail page                          | 741 lines; approximately 250 script and 305 style lines                                         |
| Dropdown                                      | 638 lines; approximately 297 script lines                                                       |
| CSS signals                                   | 248 `:global(...)` occurrences, 1 `!important`, 6 hexadecimal color literals outside tokens.css |
| Relative `from` imports in application source | 62 occurrences across 44 files                                                                  |
| `npm run check`                               | 0 errors, 1 accessibility warning in Dropdown.svelte:401                                        |
| `npm run lint`                                | Failed: formatting reported in 9 files                                                          |
| `npm test`, with workspace-local TEMP/TMP     | 106 passed, 5 failed, 111 total; 3 failing test files                                           |
| `npm run build`                               | Passed; repeats the Dropdown accessibility warning                                              |

Counts are diagnostic signals, not quotas. In particular, legitimate `:global(svg)` styling and token literals are not equivalent to reaching into another component's private structure. Large style blocks do not automatically imply large business logic.

The first test invocation encountered ENOENT errors in sandbox temporary transform files. Re-running with process-local TEMP and TMP pointing at `.tools/audit-temp` allowed all tests to execute. The five remaining failures are real baseline observations from that run:

- Three RemotePlayBack tests import `PlayBackController`, while the current controller exports `PlaybackController`. The tests also expect remote synchronization behavior; correcting capitalization alone does not establish that behavior.
- One playlist service test expected `newName/newDescription/newVisibility/newPictureIntentId`, while the implementation sent `name/description/visibility`. The playlist, album, and track edit contract has since changed: `PUT` sends the full `name/description/visibility` (or `title/tags`) and a cover change is a separate `PATCH .../image` with `imageIntentId`, so this baseline observation no longer applies.
- One discovery test receives a 502 invalid-results error from its fixture-driven service call.

Do not change expectations merely to make the suite pass. Determine the authoritative API contract and intended playback behavior first. Real-service smoke suites were not run in this review.

## Findings and proposed improvements

### 1. Unify components through explicit contracts

| Area and evidence                                                                                                                                            | Proposed change                                                                                                                                                                                                                                                   | Boundary to preserve                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| SongTable, ManagedSongTable, UploadSongRow, SongResults, RecentSongs, NowPlayingQueue, and compact Favorites markup repeat artwork/title/artist presentation | Extract a small `TrackIdentity.svelte` for genuinely matching artwork and text layouts. Centralize duration formatting and shared row action controls. Migrate collection tables first, then other consumers where their geometry matches.                        | Keep upload drafts, managed tracks, search results, and queue interactions distinct. Avoid one universal table with dozens of flags.     |
| SongTable owns search markup, filters, sorting, pagination and rows; its parent pages also own search and hide/rewrite table internals                       | Let the route own the collection query and playback selection. Give the table an explicit toolbar snippet/visibility contract and supported collection presentation variants. Keep simple pagination local until another consumer needs identical state behavior. | Selecting a sorted or paginated row must still select the correct original track and queue. Preserve the designed row sizes per context. |
| AlbumGallery and PlaylistGallery repeat card dimensions, covers, spacing and text truncation                                                                 | Introduce a shared visual card frame only for the common cover/body geometry; keep album and playlist components as domain-specific compositions. Extract the playlist card from its gallery when that gives it a coherent reusable responsibility.               | Link cards and action cards retain correct HTML semantics; an album card must not become a fake navigation link.                         |
| AlbumCard owns menu listeners, viewport positioning, submenu timers and add-to-playlist requests; the layout has a separate menu implementation              | Share menu positioning/dismissal behavior and let a music action owner coordinate mutations. AlbumCard should report an album interaction and display its pending state.                                                                                          | Preserve different track, playlist, album and mix capabilities and ownership checks.                                                     |
| Dropdown combines select options, action menus, submenus and a draggable custom scrollbar; SelectField already provides a native select                      | Keep SelectField as the native form control. Separate action-menu behavior from custom-select behavior if both inspected designs require them. Reuse small positioning/focus helpers where both consumers need them.                                              | Do not replace native controls with custom widgets merely for uniformity. Keep keyboard navigation, labeling and focus restoration.      |
| PlaylistEditor uses native dialog; PlaylistDeletionConfirmation uses a div with alertdialog semantics; SongVisualEditor has another dialog implementation    | Extract shared dialog lifecycle and shell behavior, while retaining separate confirmation and editing content. Prefer native dialog where compatible with the existing design.                                                                                    | Focus entry, focus containment, Escape, close-on-backdrop policy, focus restoration and busy-state dismissal rules must be explicit.     |
| UploadEditor, ManagedSongEditor and SongVisualEditor duplicate title/cover/genre/explicit controls                                                           | Share validated field presentation and cover picking where actually used. First classify active and dormant editors. Keep operation-specific submit and validation coordination separate.                                                                         | A new-song draft is not an existing-track update. Do not activate deferred persistence as part of component cleanup.                     |
| ui/AuthorLink reads route state, validates domain IDs, constructs preview IDs and preserves theme query parameters                                           | Move domain-aware AuthorLink to music/ and pass its navigation inputs explicitly.                                                                                                                                                                                 | ui/ should contain controls without music, preview or profile domain policy.                                                             |

Button and IconButton already provide useful primitives. Consolidate repeated action-button styles through small supported variants or snippets, including icon content if needed. Review Button's equivalent default/small/medium declarations before expanding its variant matrix. Do not wrap every native button simply to increase component reuse.

### 2. Improve CSS ownership

The highest-priority CSS issue is parent knowledge of child internals. For example, playlist detail overrides SongTable's `.filters`, `.desktop-table`, `.table-scroll`, column classes, cells, hover states, remove button and artist text starting around [line 484](<../src/routes/(app)/playlists/[id]/+page.svelte#L484>). ManagedSongTable similarly targets GenrePill internals.

1. Move each component's layout, internal selectors and interaction styling into that component. Replace parent structural overrides with a small documented variant, snippet or component custom property. Parents should control outer placement and available space.
2. Keep one global stylesheet entry. `theme/global.css` and `routes/layout.css` currently contain identical rules, but only layout.css is imported. Consolidate the active entry and remove the unused duplicate after checking tool references. Keep shared theme imports owned by AppShell.
3. Scope designed-app global behavior to the application shell. The root stylesheet currently changes focus and button cursors across every route, including native authentication. Define the intended focus behavior explicitly and preserve keyboard-visible focus.
4. Keep primitives and semantic theme tokens in tokens.css. Replace repeated hardcoded semantic colors, radii and spacing only when a matching token exists or a justified shared token is needed. Geometry such as a one-off icon offset can remain local. Preserve full Figma-derived token names.
5. Replace the UploadReview `!important` override by fixing the owning layout rule. Avoid adding specificity to compensate for unclear ownership.
6. Keep normal component CSS scoped in Svelte. Use shared CSS for actual cross-component rules such as typography helpers, accessible hidden text or table primitives only when shared ownership is clearer than a component. Do not move every style block into a companion file.
7. Document the role of Tailwind: the project imports theme/utilities while most design styling is scoped CSS. Keep scoped CSS and Musify tokens as the default; permit utilities for small layout needs. Evaluate removing Tailwind only after usage and bundle analysis demonstrate it is unnecessary.
8. Consolidate theme-preserving links and theme resolution in theme helpers instead of repeatedly building `?theme=light` strings throughout routes and domain components. Preserve existing URL behavior during migration.
9. Keep scroll ownership explicit: shell, page regions, independent queue and dialogs. Preserve the user-required hidden Home and queue scrollbars and thin theme-aware scrollbars elsewhere. Replace shared scrollbar selectors that depend on private page classes with explicit scroll-region attributes when touching those regions.

The total number of `:global` selectors should fall through removing private structural overrides. A blanket ban would also remove legitimate integration styling and is not recommended.

### 3. Separate behavior from presentation

| Current responsibility mix                                                                             | Proposed owner                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Application layout computes route flags, headings, active links and theme-preserving navigation        | A small layout navigation module with pure route metadata resolution; retain truly dynamic heading context for Upload                                                                |
| Layout reconstructs CatalogTrack objects from repeated `data-*` attributes across 11 files             | A typed music-interaction context/callback contract that receives the actual track or collection. Keep a temporary DOM adapter only while migrating existing consumers.              |
| Layout handles menu geometry, submenu timers, menu markup, actions and playlist deletion               | A music context-menu component for presentation/lifecycle, plus a focused action coordinator. The persistent layout composes it and retains ownership of PlaybackSession.            |
| Layout and playlist detail separately manage deletion/removal busy flags, uncertainty and invalidation | A shared playlist mutation coordinator built on the existing delete/membership/save modules, with component-local presentation state                                                 |
| Album creation mixes cover preview, selection, submission, desktop form and compact steps              | An AlbumEditor section and a song-selection section. Extract state coordination only where its complexity warrants it; keep saveAlbum as the network operation owner.                |
| toCatalogTrack lives in data/home.ts but is used by Library, Search and Music                          | Move shared track conversion and formatting to data/tracks.ts; keep Home-specific statistics and collection composition in data/home.ts                                              |
| Album cover validation imports describePlaylistCover                                                   | Name the genuinely shared image validation after artwork/cover requirements, and keep feature-specific metadata validation in the corresponding data module                          |
| BFF handlers repeat authentication, origin checks, JSON decoding and private response headers          | Small server/http helpers for repeated request-boundary behavior. Keep feature authorization and concrete endpoint calls visible in handlers/services. Preserve empty 204 responses. |

Keep state local to its lifetime. Menu timers and DOM listeners belong to the menu owner; upload URLs and cancellation belong to their controller; personalized player state remains per layout instance. Do not introduce a global mutable application store or generic repository/service framework.

Retain explicit uncertain mutation states. Saving, deletion and membership changes must not gain automatic retries during cleanup. Ensure a second entry point cannot bypass an uncertain-state lock established by another entry point for the same operation.

### 4. Make the file structure truthful and predictable

The existing flat component folders by responsibility are a good fit. Keep them, and add modules only when they remove a real responsibility from an existing owner.

Illustrative target additions, to be created only when the corresponding migration starts:

```text
src/lib/
  components/
    ui/
      Dialog.svelte                 # Shared lifecycle and accessible shell
      ActionMenu.svelte             # Only if separated from Dropdown
    layout/
      SideBar.svelte                # Preserve the user's exact spelling
    music/
      AuthorLink.svelte
      TrackIdentity.svelte
      MusicContextMenu.svelte
      AlbumEditor.svelte
      AlbumTrackSelection.svelte
  layout/
    navigation.ts                   # Pure route metadata/navigation rules
  music/
    interactions.svelte.ts          # Typed context state, per owner instance
  playlists/
    mutations.svelte.ts             # Shared coordination if needed by both entry points
  data/
    tracks.ts                       # Shared track conversion/formatting
  server/
    http.ts                         # Narrow, reused BFF request helpers
  theme/
    navigation.ts                   # Theme resolution and URL preservation
```

These names are candidate boundaries, not an instruction to create scaffolding. Keep small prop types, constants and single-use helpers in their component. Introduce neither per-component folders nor forwarding-only barrel exports.

Repository hygiene tasks:

- Resolve naming and documentation drift before renaming directories. OrganizationPlan describes src/scripts/Tests and a `files.src` setting, while the actual project uses src/scripts/tests and configures SvelteKit through vite.config.ts. Match documentation to the working tool configuration, then choose a single policy.
- Consolidate `docs/pending-work.md` and `docs/pending-work.md`, which differ in both spelling and content, into one maintained capability register. Fix docs/README.md's Architecture.md reference to the actual file. Do not preserve parallel authoritative registers.
- Review paired scripts: GenerateApi/generate-api and PreviewLayout/preview-layout differ; DiscoverySmoke/discovery-smoke are identical. Keep the entry points used by package.json and migrate any required behavior and references before removing alternatives.
- Verify dormant code before deletion: ManagedSongEditor has no observed application consumer; saveTrackDraft and RemoteQueue have test consumers but no observed active application wiring. Classify them as intentionally deferred, required migration work, or obsolete. No product behavior should disappear merely because import search did not find a route consumer.
- Reconcile stale capability documentation with handwritten TrackApiPaths, track update endpoints and editing tests. AGENTS.md still defers existing-track editing. Check the authoritative backend contract; do not connect dormant update flows during this structural work.
- Review generated playback-schema ownership separately from the main schema. Regenerate contracts through scripts rather than maintaining divergent handwritten endpoint copies once the backend source is available.
- Migrate touched imports to configured #lib and #route-types prefixes; finish remaining relative imports in a separate mechanical change after the structure settles. Verify extension-bearing and extensionless package subpaths in TypeScript, Vite and Vitest.
- Keep runtime logs and temporary audit outputs out of tracked source. Existing `.tools` logs are tracked; establish explicit ignore rules and remove only confirmed generated artifacts in a dedicated cleanup.

## Delivery sequence

| Phase                                      | Priority / relative size | Deliverable                                                                                                   | Acceptance criteria                                                                                                                                                                                             |
| ------------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Establish a reliable baseline           | P0 / Small-Medium        | Reconcile failing tests, source naming and API expectations; record current screenshots for affected screens  | Every baseline failure is resolved against an authoritative contract or clearly classified as deferred behavior. Test execution is reproducible without relying on this sandbox's temporary directory behavior. |
| 1. Restore CSS ownership in collections    | P1 / Medium              | SongTable contract, collection-page migration, shared duration formatter, one global CSS entry                | Favorites, playlist and mix pages no longer override SongTable private classes. Filtering, sorting, pagination and selected-track identity are preserved. Authentication remains native.                        |
| 2. Extract persistent menu behavior        | P1 / Large               | Typed music interactions, shared menu lifecycle and playlist mutation coordination                            | Layout owns shell/context creation and playback lifetime. Context menu and card actions preserve permissions, keyboard behavior and uncertain-state locks. Navigation does not recreate audio.                  |
| 3. Unify high-value visual building blocks | P1 / Medium              | Shared track identity, action controls, dialog shell and matching card frame                                  | A shared visual fix reaches migrated consumers without parent CSS patches; feature-specific layouts and semantics remain intact.                                                                                |
| 4. Simplify editors and large pages        | P2 / Medium-Large        | Album form/selection sections, common cover/field presentation, explicit active/dormant editor classification | Routes read as composition plus coordination. Cover URLs are released, requests respect owner lifetime, partial album creation stays locked, and deferred editing remains inactive.                             |
| 5. Consolidate structure and guardrails    | P2 / Medium              | Shared data placement, small HTTP helpers, canonical scripts/docs/imports, lint and CI checks                 | One authoritative path per script/document; no accidental browser-to-server dependencies; checks validate more than formatting.                                                                                 |

Deliver these as small reviewable changes. Do not combine a directory rename, behavior correction and visual component migration into the same change. Phase 0 precedes behavior-sensitive refactors; phases 1 and 2 provide the highest structural return. Expand reuse to additional screens only after the first consumers prove the contract.

## Verification and completion criteria

For each implementation slice, run the relevant meaningful tests plus check, formatting review and production build. The current `lint` command only runs Prettier: add ESLint with TypeScript/Svelte support and targeted import-boundary rules as a separate tooling change. Keep formatting as an explicit command/check, and include tests/scripts in appropriate type or lint coverage; the current tsconfig include is src and vite.config.ts.

Add behavior tests around the risks created by the refactor:

- Filtering, sorting and pagination still select the intended track and queue.
- Menus open near viewport edges, close correctly, support keyboard access, and restore focus.
- Dialogs handle focus, Escape, busy dismissal and uncertain results consistently.
- Playlist deletion/removal initiated from a card, menu or detail page shares the same safety rules and invalidation behavior.
- Playback survives route navigation and releases listeners/audio resources only when its persistent owner is destroyed.
- Cover previews release object URLs when replaced or destroyed; signed uploads remain credential-free.
- BFF helper extraction preserves unauthenticated/origin rejection, user isolation, no-store headers and empty 204 responses.

For UI changes, compare affected routes in dark/light themes at the existing designed desktop and compact sizes. Use only available approved designs; do not invent missing states or mobile layouts. Cover Home, Search, Music, Upload, Favorites, Library, playlist detail, album creation, profile, the queue and Now Playing as their shared consumers migrate. Keep browser tooling as development/test infrastructure, not a production dependency.

Run compiled smoke checks when changing sessions, BFF handling, API integration or compiled server behavior. Real API, OIDC and storage verification remains a separate integration gate and must be reported accurately.

Completion means shared components own their internals, routes compose coherent responsibilities, duplicate sources are consolidated, and the relevant behavior/visual checks pass. File-count reduction and arbitrary line limits are not acceptance criteria.

## Implementation status - 2026-11-05

### Completed in this pass

- Aligned playlist updates with the current backend request DTO at a narrow typed API-client boundary. Metadata and cover intent are sent in the single supported update request; the generated schema was not edited.
- Corrected the discovery album fixture and top-result expectation to match the existing response mapper. Replaced the stale `RemotePlayBack.test.ts` expectations with an additional `RemoteQueue.test.ts` transport behavior check and documented that production remote orchestration is still pending.
- Moved shared track mapping and duration formatting into `src/lib/data/tracks.ts`; migrated the Home, Library, Search, Music, and table consumers.
- Moved collection table layout/interaction rules into `SongTable.svelte`, added explicit toolbar/presentation props, and removed route overrides of table internals.
- Extracted `MusicContextMenu.svelte` with keyboard opening, item navigation, Escape handling, focus restoration, and a typed callback contract. A per-layout playlist mutation coordinator now shares pending/uncertain delete and membership locks between menu and detail-page consumers.
- Added a reused `TrackIdentity.svelte` for collection rows, Home recent tracks, and search results, plus a mobile `AlbumTrackSelection.svelte` section. Moved `AuthorLink` from `ui/` to `music/` and made theme/illustrative navigation inputs explicit.
- Consolidated global CSS into `src/lib/theme/global.css`, scoped focus/cursor rules to AppShell, centralized theme resolution/link generation, consolidated duplicate pending-work docs, corrected canonical paths, and added a package command for the playback API generator.

### Deliberate deferrals and remaining work

- Production remote playback remains local `PlaybackController` behavior. `RemoteQueue` is not mounted by `PlaybackSession`; restoration, cross-device takeover, remote context changes, and queue/UI synchronization remain explicit integration acceptance scenarios in `docs/playback-queue.md` and `docs/pending-work.md`.
- Album creation now delegates mobile filtering/selection to a component, but desktop panels and shared metadata fields remain composed in the route. Moving those styles and bindings wholesale needs a separate visual pass. Existing-track editing remains inactive and backend/design dependent.
- No common dialog shell or gallery-card frame was added: inspected consumers have different focus/dismissal and navigation semantics, and a visual reuse boundary has not yet been validated. AlbumCard still owns its album-specific menu lifecycle.
- BFF authentication/origin/response handling stayed visible in its current route/service owners; this pass did not add a generic HTTP helper layer. ESLint was not installed or configured; the existing lint command remains a Prettier check.
- Real OIDC, API, storage and remote multi-device integration were not verified. Browser review exercised existing desktop and compact layouts; it does not certify new design fidelity.

See the verification results below.

### Independent review and corrections

- Added regression coverage for shared pending/uncertain playlist locks, acknowledgement, reopened consumers and per-layout isolation.
- Fixed playlist-editor focus restoration after dismissal. Corrected nested menu Escape/Tab behavior and restricted arrow navigation to the active menu.
- Resolved the Dropdown accessibility warning for its auxiliary decorative scrollbar and replaced its remote icon name with the matching locally bundled icon component.
- Completed the mechanical migration of application and unit-test imports to configured #lib and #route-types prefixes, including a verified root-route type alias.
- Removed a redundant UploadReview !important rule and applied the existing shared hidden-scrollbar policy to Home and the independent queue while retaining native scrolling.
- Corrected canonical documentation links and the smoke test's stale Upload assertion. The assertion now checks a successful response, the current heading and the actual file input.
- Formatted the remaining five files without discarding the pre-existing user edits.

### Verification

- npm run check: zero errors and zero warnings.
- npm run lint: repository-wide formatting passes.
- npm test: 16 files and 117 tests pass. The sandbox invocation uses process-local TEMP/TMP under the ignored .tools/implementation-temp directory.
- npm run test:smoke: passed with simulated services, covering startup, unconfigured OIDC, permissions, cookies and BFF operations.
- npm run test:discovery: passed with simulated services, covering authenticated SSR, privacy, owned completed songs, creation, memberships, follow/unfollow and origin checks.
- Browser review: Favorites filtering and collection totals in dark/light desktop layouts; playback state across SPA navigation; context menu keyboard opening, nested dismissal and focus restoration; prefilled playlist editor and focus return; compact album filtering and selection persistence. Home and queue retain overflow auto with hidden native rails. Authentication retains native styling outside the themed shell.
- Production build passes. Real API, OIDC, storage, audio delivery and remote multi-device validation remain separate integration gates.
