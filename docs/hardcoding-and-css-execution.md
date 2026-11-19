# Iconify, hardcoded values and CSS cleanup execution

Date: 2026-11-05

## Phase A: Iconify migration

Status: source migration and compiled-server SSR evidence passed. Browser inspection confirmed populated library SVGs on Home and Favorites in dark and light themes; full glyph-to-Figma comparison and network inspection remain pending.

### Changes

- Replaced all `#lib/icons/google-material` consumers and deleted `src/lib/icons/google-material.ts`. The Material Symbols icon data now comes from individual `@iconify-icons/material-symbols/{icon}` imports.
- Replaced all `@iconify-svelte/material-symbols` component imports with individual data imports rendered by `@iconify/svelte`. The application no longer depends on that component package.
- Replaced copied standard paths in `EmptyCover.svelte`, Search, and `AlbumCard.svelte` with library data. The Musify brand SVG assets remain original artwork.
- Changed `IconButton` to accept only `IconifyIcon`; removed its Svelte-component constructor adapter and `any` types. `DropdownAction.icon` also accepts only `IconifyIcon`, not runtime icon-name strings.
- Removed the `#lib/icons/*` package alias and updated `package.json` and `package-lock.json`. Installed `@iconify-icons/material-symbols` 2.0.8 alongside the existing `@iconify/svelte` 5.2.2 and Ant Design data package 2.0.1.
- Removed inherited 1.8 px stroke attributes and overrides from icon controls. Both installed icon data packages use filled SVG paths without stroke attributes, so these overrides had no effect. Retained the play control's `scaleX(1.25)` adjustment pending rendered comparison with the Figma control.

### Migration map and visual differences

| Previous source                                      | New data import                                                                                                                                                                                                                                   | Difference to record                                                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Handwritten navigation icons in `google-material.ts` | Material Symbols `home`, `explore`, `cloud-upload-outline-rounded`, `create-new-folder-outline-rounded`, `library-music-rounded`, `favorite-outline-rounded`, and `person-outline-rounded`                                                        | Library shapes replace application-owned paths.                                                                         |
| Handwritten player controls in `google-material.ts`  | Material Symbols `play-arrow`, `pause-rounded`, `skip-previous-rounded`, `skip-next-rounded`, `shuffle-rounded`, `repeat-rounded`, `volume-off-rounded`, `volume-down-rounded`, `volume-up`, `queue-music`, and `desktop-windows-outline-rounded` | Shuffle, repeat, transport and volume details now use the library's standard geometry; the old custom vectors are gone. |
| Search path in `google-material.ts` and Search page  | Material Symbols `search`                                                                                                                                                                                                                         | Standard library search replaces the copied path. Existing Ant Design search imports elsewhere remain unchanged.        |
| Album and playlist paths in `EmptyCover.svelte`      | Material Symbols `album` and `queue-music`                                                                                                                                                                                                        | Placeholder artwork now uses standard album and queue symbols.                                                          |
| Two inline AlbumCard menu paths                      | Material Symbols `format-list-bulleted-add` and `playlist-add`                                                                                                                                                                                    | The controls use the library's play-next and add-to-queue symbols.                                                      |
| Material Symbols Svelte components                   | Matching Material Symbols per-icon data imports, including favorites, play/pause, queue, chevrons, edit/delete, add, close, search, upload, and notifications                                                                                     | Each component uses the same typed `IconifyIcon` data contract as the shared controls.                                  |

Existing Ant Design imports were already library data and remain in place where their visual mappings were established. Browser inspection found 46 SVGs on Home and 68 on Favorites, with no empty SVGs. The play, shuffle, repeat, and skip glyphs still need a direct comparison with their Figma references at the intended control sizes; the play scale correction remains until that comparison.

### Evidence

- The installed Material Symbols package is version 2.0.8. A source scan checked 74 import lines against its `exports` map; every imported icon was exported.
- `npm ls @iconify/svelte @iconify-icons/material-symbols @iconify-icons/ant-design @iconify-svelte/material-symbols --depth=0` showed the three data/rendering packages installed and no Material Symbols Svelte component package.
- Static scans found no application references to `google-material`, `@iconify-svelte/material-symbols`, `material-symbols:` name strings, `IconifyIcon | string`, or inline standard icon paths in TS/Svelte source.
- Passing local `IconifyIcon` data to `@iconify/svelte` is the documented SSR path; see [Iconify for SvelteKit](https://iconify.design/docs/icon-components/svelte/#sveltekit) and [per-icon data packages](https://iconify.design/news/2026.html#revival-of-iconify-icons-packages).
- The compiled-server discovery smoke check confirmed that each of five authenticated routes includes the locally imported Material Symbols `explore` path in its initial HTML, and that the HTML contains no Iconify API URL. This verifies server-rendered icon output; it is not a browser network capture or a hydration check.
- Network capture was unavailable through the IAB controls. The initial-HTML SSR assertion does not establish browser network behavior or hydration results.

## Phase B: Confirmed redundant CSS and exact token reuse

Status: source cleanup complete; computed-style equivalence was reviewed from source and cascade order, not verified in a browser.

- Removed the earlier compact Home `.page-content` padding rule (`17px 38px 0 32px`), which the later rule for the same selector and media condition replaced with `16px 24px 0`. The later declaration already owned the computed padding.
- Removed Button medium/small declarations that repeated the base height, padding, font size, and line height. Kept the medium secondary radius because it differs from the base radius.
- Reused the existing status error token for Button danger styling and exact neutral tokens in AlbumTrackSelection. This preserves their defined values rather than substituting nearby colors.
- The scrollbar selector correction is recorded under Phase D. It deliberately fixes which compact elements receive WebKit scrollbar track/thumb styling; it is not claimed as a computed-style-equivalent deletion.

## Phase C: Menu geometry and child style contracts

Status: source changes complete. `npm run check` passed after the changes. Desktop placement, narrow viewport containment, and the exercised keyboard/focus behavior passed browser inspection.

- Removed menu and picker width/height/row-count estimates from AlbumCard and MusicContextMenu. CSS owns menu/picker dimensions; the components measure the rendered menu and picker, align the picker from the actual submenu trigger offset, and clamp the result to the viewport.
- PlaylistPicker owns its left/right placement and viewport clamping. It measures its rendered dimensions, uses its explicit parent anchor position, and reads the shared CSS gap and gutter. Its CSS caps width and height to the available viewport and preserves native scrolling. Parent styles do not target its private `.picker` selector.
- When two 240px panels cannot fit side by side in a narrow viewport, the picker overlaps the main menu as needed while remaining inside the viewport. This preserves the existing menu and picker controls without introducing a different narrow-screen layout.
- A shared CSS custom property supplies the menu gap and viewport gutter to both menu components and the submenu positioning CSS. JavaScript reads those CSS-owned values.
- GenrePill exposes its neutral background through `--musify-genre-pill-neutral-background`. ManagedSongTable sets that property on hovered/editing desktop and compact rows, removing its private `.genre-pill` selectors while preserving the elevated hover surface.
- Fixed ArrowUp from the menu root so it focuses the last enabled item; Home, End, ArrowDown, and ArrowUp now use explicit branches.
- The two-panel menu still overflows at 390 px: the picker begins left of the viewport. No mobile menu design was introduced; the narrow viewport needs a designed fallback.

## Phase D: Accessibility, repeated cards/editors, and scrollbars

Status: accessibility and scrollbar cleanups complete. Card/editor extraction was reviewed and deliberately retained.

- Replaced the duplicate hidden-label rules in AlbumCard, MusicContextMenu, and ManagedSongTable with the explicit `.musify-visually-hidden` utility in `global.css`. It preserves the full visually-hidden behavior and live announcements. The utility is opt-in by class, so it does not restyle native authentication; the MusicContextMenu live region remains covered even though it is outside `[data-app-shell]`.
- Retained the album, playlist, and creation card styles locally. Their dimensions overlap, but their mobile, link/article/button, and context-menu states differ. A shared frame would add role/state coordination without a verified visual benefit.
- Retained ManagedSongEditor and its editor-specific style overrides as dormant deferred existing-song editing. There is no application consumer, and AGENTS.md explicitly defers that workflow pending API and design compatibility. No shared editor-field abstraction was created against a dormant second consumer.
- Removed Home and queue regions from visible-scrollbar geometry selectors because they use hidden native rails; preserved independent native scrolling and the thin theme-aware fallback for other regions. Corrected compact WebKit track/thumb pseudo-element selectors so they attach to the intended elements. Browser inspection confirmed hidden rails and native Home scrolling; independent queue movement could not be tested with the empty queue.
- Did not extract ManagedSongEditor shadow colors into a token: the editor is dormant and no established shared semantic token exists.

## Phase E: Assets, tokens, and Tailwind

Status: retain the icon verification assets, retain the complete Figma token inventory, and keep Tailwind tooling because the source still uses its utility.

- Retained all 29 SVGs under `src/lib/assets/icons/`. The source scan found no application, script, or dynamic asset-path references, but `assets/icons/README.md` records their Figma source IDs and intended slots and explicitly requires preserving the reference paths and artwork. `docs/architecture.md` also names them as historical design-verification references. No evidence establishes that provenance as obsolete. Brand artwork remains separate.
- A static scan found no `var()` consumers for these 20 declared tokens. They remain in the returned Figma source inventory and are not proven redundant with replacements:

| Token                                    | Classification                                        |
| ---------------------------------------- | ----------------------------------------------------- |
| `--musify-neutral-850`                   | Palette shade retained in the source inventory.       |
| `--musify-spacing-badge-vertical`        | Badge spacing value; no equivalent was established.   |
| `--musify-table-header-height`           | Table geometry value; no replacement was established. |
| `--musify-table-row-gap`                 | Table geometry value; no replacement was established. |
| `--musify-table-playlist-header-height`  | Playlist table geometry value distinct by name.       |
| `--musify-spacing-none`                  | Explicit zero-spacing value in the Figma scale.       |
| `--musify-spacing-quadruple-extra-large` | Figma spacing scale entry.                            |
| `--musify-spacing-icon-button-inset`     | Semantic icon-button inset value.                     |
| `--musify-table-comfortable-row-height`  | Alternate table row density value.                    |
| `--musify-font-style-regular`            | Font-style entry retained with the font inventory.    |
| `--musify-font-style-medium`             | Font-style entry retained with the font inventory.    |
| `--musify-font-style-semi-bold`          | Font-style entry retained with the font inventory.    |
| `--musify-font-size-table-header`        | Table type scale entry.                               |
| `--musify-font-size-display-small`       | Display type scale entry.                             |
| `--musify-line-height-heading-medium`    | Heading line-height scale entry.                      |
| `--musify-line-height-hero`              | Hero line-height scale entry.                         |
| `--musify-color-bg-sidebar`              | Theme semantic color with dark/light values.          |
| `--musify-color-bg-player`               | Theme semantic color with dark/light values.          |
| `--musify-color-icon-primary`            | Theme semantic icon color with dark/light values.     |
| `--musify-color-cover-placeholder-blue`  | Figma cover-placeholder color.                        |

- Kept `tailwindcss` and `@tailwindcss/vite`: `UploadSongRow.svelte` uses `sr-only`, and generated CSS includes that utility. The component also has a scoped `.sr-only` rule that covers part of its behavior, but no replacement was made; this is not absent usage. The Vite plugin, global theme/utilities imports, and package dependencies remain connected.

## Verification limits

- Final verification passed: `npm run check` (0 errors, 0 warnings), `npm test` (16 test files, 117 tests), `npm run test:smoke`, `node scripts/discovery-smoke.mjs`, `npm run build`, `npm run lint`, `npm run format`, and `git diff --check`. The discovery smoke uses the compiled test-mode server and simulated API; it checks five authenticated routes for the imported icon path in initial HTML and absence of an Iconify API URL.
- No real audio playback, server-side mutation, or browser network capture was validated. Playback preview was disabled in the fixture. The browser checks below describe UI behavior only.
- No new unit tests were added. The existing discovery smoke script was extended with compiled-server SSR assertions. The ArrowUp correction was reviewed directly; there was no existing pure navigation helper suitable for a focused unit test.

## Browser verification

The IAB session inspected the application at approximately 993 px, 1440x1000, 1024x768, and 390x844. Home was viewed in dark and light themes; additional captures are in the ignored `.tools/implementation-temp/browser-evidence/` directory, including `music-dark-desktop.jpg`, `home-dark-menu-desktop.jpg`, and `mobile-menu-overflow.jpg`. The browser console had no warnings or errors on the exercised routes.

- At 1440 px, the track menu opened its picker to the right in dark theme (menu x=481..721, picker x=729..969) and to the left in light theme (menu x=802..1042, picker x=554..794). On Home, ArrowRight opened a picker containing one illustrative `Hola` playlist, which was disabled. The first Escape closed the submenu and returned focus to its trigger; the second closed the menu and returned focus to the original song.
- At 1024x768, Home's computed compact padding was `16px 24px 0`. Home and queue report `scrollbar-width: none`. Home wheel scrolling moved to `scrollTop` 900.8 (`scrollHeight` 1429, `clientHeight` 528). The queue was empty, so independent queue scroll movement could not be verified.
- The visually hidden live region measured 1x1 px and was clipped with `inset(50%)`; it is outside AppShell. Hovering a Music row showed GenrePill's neutral light background (`rgb(235, 235, 235)`). Selecting Indie filtered the table to Midnight and Aurora.
- Music, Favorites, Library, Albums, and Search were exercised. Albums showed only the create card because there were no album cards. Searching for `Midnight` via the searchbox and Enter returned Midnight City as the top result. Switching to light theme persisted while navigating. Playback state remained Raging Wolf at 0:19 across routes, but fixture preview playback was disabled.
- At 390x844, the main menu spans x=142..382, y=398..647.6, and the picker spans x=8..248, y=598..655.6. At 320x568, they span x=72..312/y=260..509.6 and x=8..248/y=460..517.6. At 320x320, they span x=72..312/y=62.375..311.975 and x=8..248/y=254.4..312. The picker stays within the 8 px viewport gutter, overlapping the main menu where necessary. The track picker label is now "Add song to a playlist." The light-theme 390 px result also stayed within the viewport. Screenshots are `mobile-menu-fixed-390.jpg`, `mobile-menu-fixed-320.jpg`, `mobile-menu-fixed-light-390.jpg`, and `desktop-menu-fixed-light.jpg` in the ignored `.tools/implementation-temp/browser-evidence/` directory. The browser console had no warnings or errors.

AlbumCard's context menu was not exercised because no album cards were present; its picker keeps the existing Spanish accessible label through an explicit prop, but that behavior was not validated in the browser. Many playlist rows and all remaining menu contents/states were not tested. The browser session could not capture requests, so the SSR evidence above must not be read as proof that the browser makes zero Iconify network requests.
