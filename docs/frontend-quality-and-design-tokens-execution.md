# Frontend Quality and Design Tokens Execution

Date: 2026-11-13
Status: source implementation and automated verification complete; browser, Figma, and real-service validation remain pending

This document records delivered source changes associated with [frontend-quality-and-design-tokens-plan.md](frontend-quality-and-design-tokens-plan.md). It does not close the plan's broader CSS migration or design validation work.

## Structural summary

Batch S reorganized 29 components (26 moved and 3 retained) into their mapped feature owners. The `components/music/` directory now holds only `ManagedSongTable`, `SongVisualEditor`, and the retained dormant `ManagedSongEditor`. The six dormant components remain in their documented owners. The existing-track save module moved from `lib/music/save.ts` to `lib/tracks/save.ts`; its alias and callers were updated. Placement guidance was updated in `AGENTS.md` and `docs/architecture.md`. The detailed destination map and retention evidence remain in the plan's [Batch S record](frontend-quality-and-design-tokens-plan.md#batch-s-implementation-record-2026-11-12).

Existing-track update compatibility with the deployed API remains unverified. This work did not expand or repurpose its save workflow.

## Delivered source changes

### Navigation and profile copy

`src/lib/layout/navigation.ts` now resolves app route metadata in one pure function. It centralizes theme-aware navigation links, selected navigation states, route headings, and contextual bottom navigation. The app layout uses this resolver instead of repeating route checks and keeps upload heading context intact.

The layout derives profile copy from the authenticated user's trimmed name, falling back to the trimmed email when the name is blank. It does not identify authentication by comparing a display label with a sentinel string, so an account actually named "Sign in" still receives its own greeting. Created-song headings use the creator name when it has non-whitespace content and otherwise use a neutral fallback.

### Modal lifecycle and focus

`src/lib/components/upload/UploadReview.svelte` uses a native modal dialog for file-removal confirmation. It opens after rendering, focuses the keep-file action, closes on cancellation, and restores focus to its opener. After removal, focus moves to the nearest remaining enabled mobile row, or the mobile file list when no enabled row remains.

`src/lib/components/music/SongVisualEditor.svelte` uses a native modal dialog, handles Escape through its cancel event, closes through the existing owner callback, and restores focus to the opener when the editor is destroyed.

These lifecycle changes are source-reviewed. Keyboard containment, backdrop behavior, and focus return have not received browser verification.

### Static guard

`npm run check` now runs the dependency-free `scripts/check-style-contracts.mjs` check after `svelte-check`. The focused `npm run check:style-contracts` command remains available. The check reports:

- `var(--musify-...)` references without a fallback when no declaration is found in scanned CSS or Svelte styles;
- stale `#lib/music/` imports in source, tests, and scripts;
- component imports from `#lib/server/`.

The check handles nested `var()` fallbacks, style attributes, and Svelte `style:--musify-*` definitions. It recognizes only the existing optional EmptyState-to-Button dimension forwarding in `EmptyState.svelte`, where Button supplies its own size-specific fallback.

This is a static source guard. Its property-definition scan is global across the scanned styles and cannot prove that a custom property inherits in every component, theme, or runtime state. Dynamic style expressions are outside its scope.

### Album and gallery source styling

The album card, album gallery, album song table, album track selection, and Albums list/create routes now use local role variables and existing theme tokens for their reviewed dimensions and icon sizes. AlbumCard and AlbumGallery consume the shared gallery card sizing, row layout, cover, details, and text hooks used by Library and profile callers. Album-create empty states use inherited EmptyState presentation hooks. The create route's save orchestration, validation, and API workflow were not changed.

The repeated desktop/mobile album metadata fields remain in the route. Their native required-field behavior differs (desktop requires a cover and title; mobile uses its step-specific submit gating), and the two presentations have distinct layouts. A dual-mode fields component would add variant props and conditional markup without simplifying those contracts. This extraction is deferred.

These are source changes only. The album gallery contracts and resulting responsive layouts have not received browser or computed-style verification.

### Shared UI, shell, player, Home, domain, and route styling

`src/lib/theme/component-tokens.css`, imported by `AppShell`, records application-owned defaults for shared button, field, avatar, navigation, menu, icon-button, shell, player, queue, font-weight, and focus-ring roles. `Button`, `SearchField`, `IconButton`, `EmptyState`, and `EmptyCover` expose inherited geometry hooks used by their callers. Icon artwork dimensions remain independent from target dimensions; IconButton's player transport and target presentations preserve desktop and compact target sizes.

`AppShell`, the layout components, `PlayerBar`, and `NowPlayingQueue` now express reviewed dimensions through shared roles or descriptive local variables. Player heights remain 112px desktop, 96px tablet, and 72px compact; compact transport targets remain 48px around the 40px play artwork. Player controls use explicit presentation props instead of nth-child sizing. Scrollbars keep native scrolling and use thin, theme-aware rails within `[data-theme]`; only Home and the independent queue hide their rails. Authentication remains outside this themed styling. Dropdown's hidden custom rail was unreachable, so its markup, metrics, observers, and drag behavior were removed while keyboard navigation and native scrolling remain.

Home components and the Home, Explore, Search, Now Playing, mixes fallback, profile, created-songs, Favorites, mix-detail, and playlist-detail routes now use descriptive local dimension variables and inherited component/gallery/song-result hooks. Library, collection headers, SearchOverview, SongResults, GenrePill, catalog, menu, playlist editor/picker, and upload owners expose or consume scoped presentation hooks and owner-local geometry roles. Search and profile no longer style private EmptyCover, EmptyState, GenrePill, SongResults, or gallery descendants for the migrated geometry. The profile preserves its existing card content and uses the one-row compact SongResults presentation. Search retains its neutral pill's 10px desktop right padding and compact spacing token. The EmptyState action keeps callback-before-navigation priority, and an empty TopBar greeting no longer exposes an empty heading while retaining its layout slot.

Remaining authored dimensions are intentional owner-specific values: one-pixel separators and end markers, checkbox tick artwork geometry, the 37px and 39px optical cover offsets, component-local range-slider details, the brand symbol's intrinsic 40x30 display size, and IconButton padding that optically centers exported artwork. Responsive shell zero values and zero insets encode existing layout states. Shared component variables are defaults, not a replacement for route-owned values or Figma token names.

### Breakpoint ownership registry

These are existing `application` container boundaries. Keep responsive rules with the component or route that owns the affected layout; add any newly discovered component-specific boundary here rather than introducing a global breakpoint abstraction.

| Boundary                                    | Owning source                                                  | Existing responsibility                                                |
| ------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `max-width: 600px`                          | AppShell, BottomBar, PlayerBar, IconButton, HomeHero           | Compact shell, bottom bar and player targets, and Home hero visibility |
| `min-width: 768px` and `max-width: 1024px`  | Profile, Library, album gallery/create owners, CollectionShelf | Tablet grid/card layouts                                               |
| `max-width: 1024px` / `min-width: 1025px`   | AppShell and each responsive route/component owner             | Compact application layouts and desktop-only states                    |
| `min-width: 1025px` and `max-width: 1280px` | TopBar                                                         | Narrow desktop header sizing                                           |
| `min-width: 396px` and `max-width: 1024px`  | SearchOverview                                                 | Intermediate-width top-result layout                                   |
| `max-width: 1440px`                         | Albums/create route                                            | Creation form column sizing                                            |
| `max-width: 1099px`                         | ManagedSongTable                                               | Existing managed-table compact layout                                  |
| `max-width: 1600px` and `max-width: 800px`  | UploadReview and UploadSongRow (`upload-table` container)      | Upload table column and row adaptations                                |
| `(max-width: 1024px), (max-height: 568px)`  | PlaylistEditor                                                 | Compact editor layout for narrow viewport or short height              |

The registry records source ownership, not a claim that every boundary has been browser-validated. Component-specific boundaries introduced by domain and route owners should be added alongside their source changes.

## Root-review follow-ups

- Added missing and whitespace-only creator-name coverage, plus profile greeting cases for trimmed names, email fallback, the literal name "Sign in", and unauthenticated display.
- Updated UploadReview focus restoration to skip disabled rows and to fall back to its list.
- Fixed nested-variable scanning so a missing variable inside another variable's fallback is reported.
- Confirmed the specific `#lib/theme/*` import resolves without an extension and the generic `#lib/layout/*` import uses an explicit `.ts` extension.

## Final verification (2026-11-13)

The combined frozen source passed these checks:

| Check                                               | Result                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run check` (including `check:style-contracts`) | Pass; 0 errors and 0 warnings                                                                                       |
| `npm run lint`                                      | Pass                                                                                                                |
| `npm test`                                          | Pass; 145 tests across 19 files                                                                                     |
| `npm run test:smoke`                                | Pass; startup, unconfigured OIDC, permissions, cookies, and BFF behavior with a local simulated API                 |
| `npm run test:discovery`                            | Pass; authenticated SSR, privacy, owned completed tracks, creation, memberships, follow/unfollow, and origin checks |
| `npm run build`                                     | Pass; production build completed and production output was restored after test-mode suites                          |
| Import graph review                                 | Pass; 179 source modules with no unresolved imports, cycles, or component-to-server imports                         |
| `git diff --check`                                  | Pass                                                                                                                |

The navigation resolver has focused coverage in `tests/layout-navigation.test.ts` (15 tests). Temporary negative probes also confirmed the style-contract guard catches nested and direct undefined variables, an inline undefined variable, a stale import, and a component-to-server import; the probe file was removed afterward.

Two compiled smoke expectations were corrected to match unchanged source in `HEAD`: the Search route uses `<title>Search - Musify</title>` and an accessible `Song results` region, and the app layout imports `explore-outline-rounded`. The prior smoke fixtures expected the unsupported string `Search Musify` and `material-symbols/explore`. Product copy, route markup, and navigation icon were not changed to satisfy those stale expectations; the smoke checks still assert rendered results/SVG and the existing privacy and token safeguards.

Root's additional CSS source and cascade review checked inherited page gutters and offsets, bleed/backdrop calculations, notification defaults, and shape/shorthand roles. The final six local aliases for TrackIdentity's 17px line height, SongTable's 240px and 140px toolbar heights, and Library's 20px top offset, 150px grid track, and 900px maximum width were confirmed to preserve their exact source values. This is source-level cascade review, not computed-style or browser evidence.

## Pending verification slots

| Area                                        | Source status                                                                                              | Pending verification                                                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Combined application                        | Automated checks, smoke suites, build, import graph review, and whitespace checks passed as recorded above | None for the recorded automated checks                                                                                          |
| Navigation, responsive layouts, and dialogs | Source, route tests, and static cascade review are complete                                                | Browser checks for route selection, theme preservation, breakpoint layouts, keyboard containment, Escape, and focus restoration |
| Design fidelity                             | Variables and ownership were migrated against source values and documented Figma naming policy             | Browser screenshots/computed styles and live Figma comparison at the plan's viewport/state matrix                               |
| Service compatibility                       | No API capability was added or enabled by this work                                                        | Existing-track metadata update compatibility with the deployed API and other connected-service behavior remain unverified       |

Browser verification was not completed: the in-app loopback attempt timed out, and the native computer-use attempt stopped under its URL-confidence policy. No browser screenshots, computed-style comparison, live Figma inspection, or real-service validation are claimed for this execution record.
