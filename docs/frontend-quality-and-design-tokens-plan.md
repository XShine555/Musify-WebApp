# Frontend quality and design token plan

Date: 2026-11-12
Status: source implementation delivered; automated verification passed; visual and real-service validation pending

## Purpose and scope

Improve frontend structure, maintainability, UI consistency, accessibility, and CSS ownership. Standardize dimensions with descriptive variables while preserving the verified designs and supported behavior. Component ownership and navigation through the codebase are first-class deliverables, scheduled before widespread style changes.

The reviewed frontend is `WebApp`: Svelte 5, SvelteKit 3, strict TypeScript, scoped component CSS, shared theme files, and Tailwind utilities. `TauriExperimental` hosts the WebApp and has no separate interface to standardize. Backend changes and desktop packaging are outside this plan.

This is a source-based review of every Svelte/CSS file, with focused inspection of shared controls, layout, player, forms, menus, and the largest routes. No browser captures, computed-style comparison, live Figma inspection, or real-service validation were performed in this review. UX findings below distinguish source evidence from behavior requiring verification.

Follow [AGENTS.md](../AGENTS.md) and [architecture.md](architecture.md). The delivered source changes and dated check results are recorded in [frontend-quality-and-design-tokens-execution.md](frontend-quality-and-design-tokens-execution.md); browser, Figma, and real-service gates remain open. Continue the delivered work in [improvement-plan.md](improvement-plan.md) and [hardcoding-and-css-execution.md](hardcoding-and-css-execution.md); do not restart completed extractions. Coordinate performance work with [performance-and-ux-plan.md](performance-and-ux-plan.md), and keep service/design gates in [pending-work.md](pending-work.md).

## Initial audit baseline (2026-11-12)

| Measure                                         | Observed result                                                   |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| Application source, excluding declaration files | 71 Svelte files, 107 TypeScript files, 6 CSS files                |
| Style inventory                                 | 77 Svelte/CSS files inspected; 74 contain styles                  |
| Shared tokens                                   | 125 distinct custom property names declared in `theme/tokens.css` |
| Pixel literals outside `tokens.css`             | 1,063 occurrences across 69 files                                 |
| Global selector usage                           | 162 `:global(...)` occurrences; 0 `!important` occurrences        |
| `npm run check`                                 | Pass: 0 errors, 0 warnings                                        |
| `npm test`                                      | Pass: 18 test files, 130 tests                                    |
| `npm run lint`                                  | Fail: formatting in ManagedSongTable, Explore, and Now Playing    |

Counts come from recursive source scans of `src/`, extracting Svelte style blocks and standalone CSS. Pixel counts include query thresholds, comments, shadows, and deliberate visual corrections. They indicate review scope, not 1,063 defects or a target of zero literals. Global selectors also include legitimate SVG and shell styling. Passing unit tests does not establish compatibility with the deployed services. Build and integration smoke checks were not rerun for this planning task.

### Complete style coverage

| Area                 | Files inspected | Files containing styles | Pixel occurrences outside `tokens.css` | Implementation focus                                           |
| -------------------- | --------------- | ----------------------- | -------------------------------------- | -------------------------------------------------------------- |
| `components/ui/`     | 10              | 10                      | 76                                     | Control sizes, icon sizing, fields, slider geometry, states    |
| `components/layout/` | 7               | 7                       | 69                                     | Shell geometry, navigation, gutters, responsive ownership      |
| `components/home/`   | 4               | 4                       | 50                                     | Hero, shelves, covers, existing responsive variants            |
| `components/music/`  | 29              | 29                      | 397                                    | Tables, forms, dialogs, menus, cards, upload states            |
| `components/player/` | 3               | 3                       | 84                                     | Transport controls, queue, progress, focus, motion             |
| `theme/`             | 6               | 6                       | 7                                      | Token sources, shared rules, scrollbars, transitions, fonts    |
| `routes/`            | 18              | 15                      | 380                                    | Page composition, collection overrides, responsive duplication |

## Findings and priorities

| Priority | Source evidence                                                                                                                                                                                                                                         | Planned improvement                                                                                                                                                                   | Completion evidence                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | The lint command only runs Prettier and currently reports three files.                                                                                                                                                                                  | Restore formatting in those files as a separate mechanical change; document that formatting and static analysis are different checks.                                                 | Existing lint command passes; no unrelated formatting diff.                                                                             |
| P1       | `Button.svelte` repeats heights of 40/44/34px and a 10px radius. `SearchField.svelte` owns 46/44px heights and a 23px radius. `IconButton.svelte` owns 24/40/42/48px boxes.                                                                             | Introduce descriptive dimension contracts, retaining distinct values and variants where the design differs.                                                                           | Migrated controls resolve to the same geometry in dark/light and existing responsive states.                                            |
| P1       | `AppShell.svelte` repeats 285px queue width, has a 288px sidebar column, and sets 94px top-bar and 112/96px player heights through local variables.                                                                                                     | Give each layout dimension one owner; use full, prefixed variable names and derive related calculations from it.                                                                      | Queue opening, page sizing, navigation and player placement remain correct at boundary widths.                                          |
| P1       | PlayerBar targets child buttons, SVGs, SVG paths, and button order. Favorites, playlist and mix routes target SearchField internals.                                                                                                                    | Add supported size/presentation contracts to controls; let consumers set documented variables or props rather than private selectors.                                                 | Migrated parents no longer depend on child markup or button index for geometry/visibility.                                              |
| P1       | `scrollbars.css` uses unscoped `*` selectors to hide all scrollbars. The written policy preserves hidden Home/queue rails and thin themed rails elsewhere.                                                                                              | Reconcile the policy with current source and recorded user decisions, then scope shared rules to application regions. Preserve independent native scrolling.                          | Home and queue remain independently scrollable with hidden rails; other regions follow the confirmed policy; native auth is unaffected. |
| P1       | UploadReview's removal confirmation uses `role="dialog"` without source-local focus management. SongVisualEditor handles Escape but has no native modal lifecycle or focus containment. PlaylistEditor already uses native `dialog` and restores focus. | Verify keyboard entry, containment, Escape and return focus in active modals; reuse a small lifecycle responsibility only where semantics match.                                      | Keyboard verification passes without trapping focus after close or allowing background actions during a modal.                          |
| P1       | IconButton's base box is 24px and PlayerBar reduces some buttons to 20px. Several actions depend on hover or compact layouts.                                                                                                                           | Inspect pointer targets independently of icon artwork, keyboard discoverability, and focus visibility. Record needed design changes before changing geometry.                         | Existing actions remain accessible by keyboard and pointer across verified layouts.                                                     |
| P2       | Album creation has 836 lines, including roughly 519 style lines. ManagedSongTable has 838 lines. The app layout has 713 lines.                                                                                                                          | Extract distinct responsibilities and real duplication, starting with form sections, route metadata and editor coordination. File length alone is not a reason to split.              | Routes compose sections; visual components receive typed data/callbacks; no forwarding-only wrappers.                                   |
| P2       | AlbumCard and MusicContextMenu both manage menu placement, listeners and submenu timers. AlbumCard also performs a membership request.                                                                                                                  | Compare the current lifecycle contracts, then share coherent behavior where equivalent and delegate mutations to the existing operation owner.                                        | Positioning, dismissal, ownership checks and shared pending/uncertain locks remain correct.                                             |
| P2       | Upload and playlist/editor paths call `window.alert`. The app layout has a fixed `Hello, ZITADEL Admin` greeting.                                                                                                                                       | Use supported profile data for personalized copy, keep fixture copy within fixture mode, and map failures to existing designed feedback. Missing feedback designs stay explicit gaps. | No real user sees another user's fixture identity; failure messages preserve drafts and describe recovery.                              |
| P2       | Dropdown references `--musify-scrollbar-track`, which has no source declaration; the containing custom rail currently has `display: none`.                                                                                                              | Determine whether the decorative rail still has a valid consumer. Define its intentional theme contract or remove proven dormant rendering, styles and behavior together.             | No unresolved active token reference; no blind removal of native scrolling or keyboard selection.                                       |
| P3       | Tests cover domain and server behavior; the configured lint command provides no semantic lint rules or CSS token policy.                                                                                                                                | Add narrowly scoped static checks after verifying compatibility with the installed toolchain; start by reporting existing debt.                                                       | New code cannot silently add unapproved shared dimensions, broken token references or private child-style dependencies.                 |

Existing-track editing is present in current source, while AGENTS.md and older implementation notes describe it as deferred. PendingWork records local protocol checks but leaves deployed compatibility unverified. Reconcile that status before refactoring the workflow. Do not enable, disable, or expand operations merely as a cleanup side effect.

## Structural organization and component ownership

### Diagnosis

Before Batch S, `src/lib/components/music/` held 29 mixed-responsibility components and `src/lib/music/` held the existing-track save operation. The actual `/music` route directory contains only `+page.svelte` and `+page.server.ts`. These three uses of "music" described different scopes.

The component folder mixes upload drafts, album creation, playlists, search composition, reusable catalog presentation, collection actions and existing-track management. The import graph establishes actual owners: UploadReview belongs to Upload; SearchOverview belongs to Search; AlbumSongTable and AlbumTrackSelection belong to album creation. Shared use is also real: SongResults serves Search and profile pages, while SongTable serves Favorites, playlist detail and mix detail. These shared components must not move under one consuming page.

The revised structure keeps flat directories per meaningful responsibility and extends the architecture guide to match the implemented features. Batch S updated architecture.md and AGENTS.md with the first moves so contributors have one placement guide. The map below records the completed structural placement; later batches handle tokens and presentation changes.

### Applied destination map

Destinations below are relative to `src/lib/components/`. Keep existing component names during the move; evaluate renames in separate changes where their meaning is misleading.

| Destination    | Current components                                                                                                  | Ownership and limits                                                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `music/`       | ManagedSongTable, SongVisualEditor, ManagedSongEditor (dormant)                                                     | Presentation specific to the existing `/music` management workflow. It must not collect every component concerning music.                                                                        |
| `upload/`      | UploadDropZone (dormant), UploadReview, UploadEditor, UploadSongRow                                                 | New-file draft review and editing. Keep their operation coordinator in the existing `lib/upload/`; do not reuse upload saves for existing-track updates.                                         |
| `albums/`      | AlbumCard, AlbumGallery, AlbumSongTable, AlbumTrackSelection                                                        | Album presentation and creation sections, including reuse by Search and profile pages.                                                                                                           |
| `playlists/`   | CollectionActions (dormant), PlaylistGallery, PlaylistEditor, PlaylistDeletionConfirmation, PlaylistPicker          | Playlist presentation and selection, including reuse by Library, album actions and collection menus. Keep mutation coordination in the existing `lib/playlists/`.                                |
| `search/`      | SearchOverview, UserResults                                                                                         | Search result composition and user result presentation. Shared song/album/playlist rendering stays with its domain owner.                                                                        |
| `catalog/`     | AuthorPill and AuthorLink (dormant), TrackIdentity, SongTable, SongResults, TablePagination, GenrePill, StatusBadge | Shared catalog presentation used across pages, independent of feature orchestration. TablePagination currently contains song-specific copy and labels, so it is not yet a generic `ui/` control. |
| `collections/` | CollectionHeader, CollectionTabs (dormant), MusicContextMenu                                                        | Presentation shared across collection types and their existing actions. Keep playlist-specific pickers in `playlists/` and operation execution with its coordinator.                             |

Static review found no direct route consumers for UploadDropZone, ManagedSongEditor, CollectionActions, CollectionTabs, or AuthorPill; AuthorLink is imported only by AuthorPill. No dynamic component loading was found in application source. All six were retained in their mapped owner directories because import absence alone does not establish that documented or designed work is obsolete. Batch S decisions (2026-11-12):

| Dormant component | Usage and retention evidence                                                                                                                                                              | Batch S disposition                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| UploadDropZone    | No application import. `docs/plans/figma-component-map.md` maps the Music/UploadSongs full-screen design to this component.                                                                 | Retain in `upload/` as the file-selection surface with recorded design provenance; it is not currently rendered. |
| ManagedSongEditor | No application import. `pending-work.md` tracks existing-song editing, and `hardcoding-and-css-execution.md` records this editor as deferred while deployed compatibility remains unverified. | Retain in `music/` as dormant management UI. Do not activate it or reuse it for new-song upload.                 |
| CollectionActions | No application import or documented retirement decision; the component contains playlist action presentation.                                                                             | Retain in `playlists/` as dormant collection action UI, pending a consumer.                                      |
| CollectionTabs    | No application import or documented retirement decision; the component contains collection section tabs.                                                                                  | Retain in `collections/` as dormant shared collection presentation, pending a consumer.                          |
| AuthorPill        | No route import; it composes AuthorLink. Existing implementation notes retain author metadata presentation.                                                                               | Retain in `catalog/` with AuthorLink; neither component is currently reachable from a route.                     |
| AuthorLink        | Imported only by AuthorPill. `docs/improvement-plan.md` records its domain-aware profile-link behavior and prior extraction.                                                               | Retain in `catalog/` with AuthorPill until that author presentation is explicitly retired.                       |

### Batch S implementation record (2026-11-12)

All 29 original component filenames now live in their mapped responsibility directories. `components/music/` contains only ManagedSongTable and SongVisualEditor plus the retained dormant ManagedSongEditor. `lib/music/save.ts` moved to `lib/tracks/save.ts`; component callers and the TrackEditing test use `#lib/tracks/save`, and package.json no longer exposes `#lib/music/*`. The six dormant-file outcomes and evidence are listed above. Architecture placement guidance was updated in both `docs/architecture.md` and `AGENTS.md`.

The source inventory confirms the destination files exist and no music module directory remains. This structural move did not change component markup, behavior, or CSS. Automated checks and visual comparison are not claimed here; run the implementation checks after the concurrent presentation work settles, and retain visual verification in the batch validation record.
The `catalog/` boundary is shared track identity, rows, result lists and metadata presentation. It must not absorb upload forms, playlist mutations, page-level search, player state or server integration. `ui/` remains domain-independent; `home/`, `layout/` and `player/` retain their existing responsibilities. Do not introduce ambiguous `shared/`, `common/` or `misc/` destinations.

For non-component code, Batch S moved `lib/music/save.ts` to `lib/tracks/save.ts` to name its existing-track operation explicitly. Its callers and test import now use `#lib/tracks/save`, and package.json maps `#lib/tracks/*` to `src/lib/tracks/`; the obsolete `#lib/music/*` mapping is removed. Keep server access in `lib/server/`, pure transformations in `lib/data/`, generated contracts in `lib/api/` and styles in `lib/theme/`. Do not reorganize every layer into a parallel feature tree or split `types/music.ts` merely to imitate component folders.

### Dependency rules and migration procedure

1. Map each component's direct consumers, responsibilities, side effects and retained design provenance. Resolve the six conditional files explicitly before moving them.
2. Move one responsibility group with its import updates in a single change. Keep markup, behavior and CSS unchanged during that change. Do not add forwarding components, compatibility barrels or new abstractions just to preserve old paths.
3. Keep routes responsible for page composition, catalog presentation independent of feature-specific forms, and UI controls independent of music contracts. Albums and collection actions may compose a playlist picker, but must not introduce a reverse dependency from playlist components into those owners.
4. Keep event listeners, menu state, file previews and request lifetimes with their existing owners during moves. Extract behavior separately after the new placement is verified.
5. Check every old path in source, tests, scripts, package imports and current documentation. Update authoritative guidance immediately; clearly marked historical records may retain historical paths. Check aliases and server/browser boundaries, then run check, tests and build for the moved group.
6. Update the style inventory to the new paths before token migration. Compare the same routes and states to establish that a structural change did not change the interface.

Structural acceptance: `components/music/` contains only the management workflow's retained components; all 29 original files have a recorded destination or justified removal/deferral; no unresolved old imports, circular dependencies or new catch-all directories remain. Local prop types, helpers and scoped styles stay in their component unless a distinct responsibility or actual reuse justifies extraction.

## Variable model and naming

### Ownership rules

1. Keep the Figma-derived palette, spacing, radii and typography inventory in `theme/tokens.css`. Preserve complete source names, word order and `--musify-` prefixes. Do not delete an unused Figma variable solely because a source scan finds no consumer.
2. Reuse a variable only when its meaning and computed value match. An icon size must not depend on a spacing variable just because both currently equal 24px.
3. Add a shared application semantic variable when multiple consumers represent the same visual role. A small `theme/component-tokens.css` is proposed for these contracts, imported once by AppShell when actual shared entries exist. Clearly separate these application contracts from exported Figma names.
4. Keep component-only dimensions local to their owner, with descriptive prefixed names. Move them into shared scope only when genuine consumers require the same contract. For example, repeated queue width calculations can share a variable inside AppShell without adding a global token.
5. Set responsive values on the owning component or shell and let descendants inherit them. Avoid repeating a fixed size in CSS, markup and JavaScript. Runtime measurements remain runtime measurements.
6. Keep dark/light differences in theme scopes, with shared geometry unless the inspected design explicitly differs. Keep the native authentication page outside application styling.

### Proposed semantic contracts

These names are proposals for application-owned variables. Confirm Figma bindings and existing consumers before choosing their final scope. Values below describe current source, not newly approved design measurements.

| Family            | Proposed names                                                                                                                         | Current values or intended use                                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Button dimensions | `--musify-button-height-default`, `--musify-button-height-large`, `--musify-button-height-compact`, `--musify-button-radius-secondary` | 40px, 44px, 34px, 10px                                                     |
| Field dimensions  | `--musify-search-field-height-default`, `--musify-search-field-height-collection`, `--musify-search-field-radius-default`              | 46px, 44px, 23px                                                           |
| Icon artwork      | `--musify-icon-size-small`, `--musify-icon-size-medium`, `--musify-icon-size-large`                                                    | Candidate 16px, 20px, 24px roles; preserve special variants                |
| Icon buttons      | `--musify-icon-button-size-inline`, `--musify-icon-button-size-notification`, `--musify-icon-button-size-play`                         | Current 24px, 42px, 48px boxes; hit target reviewed separately             |
| Layout            | `--musify-shell-sidebar-width`, `--musify-shell-top-bar-height`, `--musify-shell-player-height`, `--musify-shell-queue-width`          | Current 288px, 94px, responsive 112/96px, 285px; scoped to owner           |
| Artwork and rows  | Descriptive roles such as `--musify-track-cover-size` and the existing `--musify-table-row-height`                                     | Compare collection, managed, upload and queue contexts before sharing      |
| Typography        | Numeric `--musify-font-weight-regular`, `--musify-font-weight-medium`, `--musify-font-weight-semi-bold` where reused                   | Current 400/500/600 values; Figma font-style string tokens remain separate |
| Focus and borders | `--musify-focus-ring-width`, `--musify-focus-ring-offset`, `--musify-border-width-subtle`                                              | Reused outline/border dimensions; preserve state-specific visibility       |
| Motion            | Role-based names such as `--musify-motion-duration-menu` and `--musify-motion-duration-queue`                                          | Preserve existing durations initially; validate reduced-motion behavior    |

Use full words such as `small`, `medium`, `sidebar`, and `placeholder`. Avoid `xs`, `md`, `size1`, `value24`, or a global token for every unique number. Keep `SideBar` as the component name.

### Migration rules and exceptions

- First replace exact values with existing variables of the correct meaning. Next introduce missing role variables. Treat any change in the actual size as a separate visual decision.
- Audit width, height, min/max dimensions, flex basis, grid tracks, padding, gaps, margins, radii, typography, borders, outlines, cover dimensions and icon attributes. Include transitions, shadows and offsets in the inventory even when their ownership stays local.
- Preserve percentages, fractional grid units, `auto`, `minmax`, unitless line heights and meaningful zeroes. These express layout behavior and do not automatically need variables.
- Keep query thresholds in a documented breakpoint registry. Ordinary CSS custom properties cannot directly replace media/container query thresholds. Retain the existing literal thresholds initially; introduce generated query definitions only if repeated maintenance warrants build tooling.
- Distinguish application container boundaries from table-specific thresholds: 1024/1025px application behavior is not interchangeable with the 800/1600px upload table or 1099px managed table rules. Verify both sides of each boundary.
- Keep current units during mechanical migration. Evaluate `rem` for typography and controls with browser zoom/text scaling in a separate verified pass; do not convert all pixels with a global formula.
- Make CSS own icon presentation dimensions, including SVGs produced by Iconify. Do not pass a CSS `var(...)` string into an API expecting a numeric icon size. Preserve view boxes, artwork corrections, local icon imports and SSR behavior.
- Review optical offsets, hairlines, shadows, hidden-accessibility geometry and unique unbound Figma measurements individually. Document an intentional literal rather than forcing it into an unrelated scale.
- Do not remove CSS because one viewport does not exercise it. Check responsive branches, theme states, snippets, portals, data attributes, loading/error/disabled states and dynamic class usage first.

## Delivery plan

Each batch should be independently reviewable. Separate structural moves, mechanical token substitutions, and changes to behavior or appearance. Structural batch S precedes token and CSS migration so the changes are applied in their intended owners.

| Batch | Priority and scope                              | Dependencies | Deliverable and exit condition                                                                                                                                                                                            |
| ----- | ----------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | P0: baseline and status reconciliation          | None         | Format the three reported files; reconcile scrollbar/editing notes; capture the existing designed layouts and active states. Record existing failures before changing code.                                               |
| S     | P1: component ownership and structure           | Batch 0      | Apply the destination map one responsibility group at a time; resolve dormant files, update aliases/imports and architecture rules, and verify unchanged behavior before styling.                                         |
| 1     | P1: token inventory and ownership               | Batch S      | Register existing dimensions by role, owner, source, consumers and exceptions. Confirm naming against available Figma variables; document breakpoint ownership.                                                           |
| 2     | P1: shared UI controls                          | Batch 1      | Migrate Button, IconButton, SearchField, SelectField, RangeSlider, Avatar, covers and Dropdown. Add only demonstrated shared size contracts and preserve disabled/focus/pressed states.                                   |
| 3     | P1: shell, player and scroll                    | Batch 2      | Migrate layout geometry and player/queue dimensions. Remove migrated private button selectors. Scope scrollbar behavior and verify independent scroll, audio continuity and responsive boundaries.                        |
| 4     | P1/P2: Upload, then Library                     | Batches 2-3  | Standardize upload editor/review/row dimensions, then playlist forms, collection headers, galleries and tables. Address active modal lifecycle risks in the same consumers. Preserve pending/uncertain mutation handling. |
| 5     | P2: remaining routes and responsibility cleanup | Batches 2-4  | Cover Home, Explore, Search, Music, Albums/create, Favorites, playlist/mix detail, Now Playing and both profile routes. Extract coherent sections, remove verified dead CSS and migrate remaining private overrides.      |
| 6     | P3: prevention and final verification           | Batches 0-5  | Add focused static checks, update component/style contracts and close the inventory with migrated or justified entries. Consolidate stale plan status without deleting design provenance.                                 |

Batch 4 keeps the existing product priority of new-song upload before Library. Shared controls, shell and critical accessibility work come first because both workflows depend on them. Broader performance changes, caching or virtualization require measured evidence and stay in the linked performance plan.

## Code quality work within each batch

- Preserve typed props and generated route/API types; remove unsafe assertions only when a real validation/narrowing boundary can replace them.
- Keep `$derived` for computed values and `$effect` for actual synchronization. Verify teardown of listeners, observers, timers, file previews and abortable requests when their owners change.
- Keep presentation separate from mutation orchestration. Reuse the existing playlist coordinator and playback lifetime; preserve request-specific server state and user isolation.
- Prefer clear names, early validation and conceptual spacing. Consolidate repeated pure transformations where actual reuse exists, without creating a generic utility or service layer.
- Preserve stable keys, correct track identity after filtering/sorting/pagination, URL-backed navigation state, real API capability checks and fixture safeguards.
- Inspect custom CSS and Tailwind usage together before removing either. Keep historical icon verification assets and original brand artwork unless their documented purpose has ended.
- Do not create a universal table, card or editor with numerous flags just to reduce line counts. Shared geometry does not establish shared interactions or semantics.

## Validation and acceptance

### Visual and UX matrix

Capture comparable before/after states in both themes at existing source viewport sizes, including 390px, 1024px and the desktop reference. Exercise 600px and 1024/1025px boundaries, plus component-specific table breakpoints. Test intermediate widths and browser zoom for overflow and focus loss without inventing new responsive designs.

Include Home, Explore/Search, Music, Upload, Albums/create, Library, Favorites, playlist/mix detail, profile/created songs, Now Playing and the persistent player/queue. Exercise populated and existing empty states, long text, failed covers, disabled/pending actions, open menus/submenus and active dialogs. Verify authentication remains native.

Check keyboard navigation, visible focus after pointer-to-keyboard switching, activation keys, modal containment and focus restoration, target usability, text contrast, screen-reader labels and reduced motion. Source review alone cannot certify these results. Record missing state designs in PendingWork rather than inventing replacements.

### Technical verification

- Run `npm run check`, `npm run lint`, `npm test` and `npm run build` for implementation batches as appropriate. Keep diffs restricted to the batch. Documentation-only updates require content/format checks, not an application rebuild.
- Add behavioral regression tests only where a meaningful risk changes: dialog lifecycle, disabled interactions, mutation races, track selection and state isolation. Avoid tests that merely assert a CSS literal equals its new variable.
- Run integration smoke checks when sessions, API integration, startup or compiled server behavior change. Coordinate real connected-service scenarios with the existing user-owned functional validation gate.
- Compare computed sizes and screenshots for token substitutions. If geometry changes unexpectedly, inspect cascade, inheritance and responsive scope before proceeding.

### Definition of done

- Components have explicit feature or shared-domain owners; the original `music/` catch-all is resolved according to the structural acceptance criteria above.
- Every reviewed size family has a descriptive variable with a clear owner, or a documented reason to retain a literal.
- Shared controls have explicit presentation contracts; migrated parents do not reach into their private structure.
- Remaining global rules have deliberate scope; no application reset or scrollbar rule changes native authentication unintentionally.
- Design differences remain intentional: matching numbers are not forced into one role, and unsupported states/features remain delivery gaps.
- Required checks pass, visual/keyboard evidence is recorded, and no playback continuity, independent scrolling, upload-draft or mutation-state regression remains open.
- Documentation distinguishes delivered code, proposed changes, design verification and real-service validation. No historical check is presented as a fresh result.
