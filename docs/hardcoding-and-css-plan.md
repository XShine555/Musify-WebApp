# Iconify, hardcoded values and CSS cleanup plan

Date: 2026-11-05

Implementation outcomes and final verification are recorded in [hardcoding-and-css-execution.md](./hardcoding-and-css-execution.md).

## Objective and scope

Remove manually maintained standard icons, unnecessary hardcoded values, redundant CSS and duplication that increases maintenance cost. Keep intentional design values and domain constants when removing them would only add indirection.

This is a new planning pass over the working tree after the earlier refactor. It does not execute the proposed changes. Existing implementation changes remain intact. The findings below describe current source, not a browser-certified visual audit.

The user's preference is explicit: standard icons must come from Iconify libraries. The custom paths in google-material.ts are therefore a replacement target even where their comments claim exact Figma geometry. Renaming that file or moving its path strings elsewhere would not satisfy this request.

## Findings

| Finding                                                            | Evidence in the current source                                                                                                                                                                                                  | Decision                                                                                                                                                                 |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Standard icons are maintained as application SVG data              | google-material.ts exports 35 constants, including 17 inline SVG bodies, and has 13 importing application files                                                                                                                 | Replace its consumers with direct library imports and delete the module.                                                                                                 |
| Custom standard icons also exist outside that module               | EmptyCover.svelte:16 and :21 copy album/playlist paths; search/+page.svelte:31 defines a search icon; AlbumCard.svelte:257 and :268 contain two inline control SVGs                                                             | Include these in the same migration. Deleting google-material.ts alone is insufficient.                                                                                  |
| Multiple icon delivery contracts coexist                           | 25 source files import @iconify/svelte; 22 import @iconify-svelte/material-symbols; 20 import @iconify-icons/ant-design. These counts overlap                                                                                   | Prefer one typed contract for shared UI controls; do not leave an indefinite compatibility branch.                                                                       |
| IconButton hides incompatible types behind any                     | IconButton.svelte:6 declares a constructor with any arguments/result and branches on typeof icon                                                                                                                                | Remove this workaround when standardizing the icon contract.                                                                                                             |
| Icon CSS compensates for artwork differences                       | IconButton.svelte:69 scales play SVGs horizontally; :113 overrides descendant stroke widths                                                                                                                                     | Reassess with the chosen library glyphs. Retain only sizing/stroke adjustments that are still needed and visually verified.                                              |
| Home has a confirmed overwritten rule                              | (app)/+page.svelte:143 and :148 use the same max-width:1024px container condition and .page-content selector; the later padding replaces the entire earlier padding                                                             | Delete the earlier padding block. This is a concrete cascade redundancy.                                                                                                 |
| Button repeats its own defaults                                    | Button.svelte:56 repeats base height, padding, font size and line height for medium; :62 repeats base height and padding for small. The secondary/medium rule repeats the base font size                                        | Remove redundant declarations while preserving actual variant differences, including the secondary/medium radius. Do not remove prop values until consumers are checked. |
| Menus duplicate both CSS and geometry knowledge                    | MusicContextMenu.svelte:54 and :627 repeat 240 as a JS constant and CSS width; AlbumCard.svelte:21, :417 and :427 repeat menu widths; PlaylistPicker.svelte:61 repeats that geometry again                                      | Give each visual dimension one owner; derive positioning from rendered dimensions where appropriate.                                                                     |
| Identical accessibility CSS is copied                              | AlbumCard.svelte:480 and MusicContextMenu.svelte:679 have the same eight visually-hidden declarations                                                                                                                           | Share one explicit accessibility utility in the existing style layer. Preserve live announcements and accessible names.                                                  |
| Parent components still know child internals                       | ManagedSongTable.svelte:416 targets GenrePill's private classes; both menu implementations target .picker through :global                                                                                                       | Replace structural overrides with a small public style hook or placement prop owned by the child.                                                                        |
| Color literals duplicate available primitives or repeated meanings | AlbumTrackSelection.svelte:121 uses #2a2a30 and :133 uses #050506, both already in tokens.css. UploadEditor.svelte:231 and ManagedSongEditor.svelte:184 repeat #00000059. Button.svelte:88 and :92 define danger colors locally | Reuse exact existing tokens first; consider shared semantic colors only when the meaning and bindings are established.                                                   |
| Collection card geometry is repeated                               | AlbumCard.svelte:311, AlbumGallery.svelte:43 and PlaylistGallery.svelte:47 repeat much of the tile/cover/text styling                                                                                                           | Compare the complete states before sharing the visual frame. Keep link, article and action semantics distinct.                                                           |
| Legacy icon assets may be unused                                   | All 29 SVGs under assets/icons have no literal basename references in application TS/Svelte/CSS; no assets/icons or import.meta.glob reference was found in that source scan                                                    | Candidate deletion after checking scripts, documents and any dynamic references. Keep brand artwork separate.                                                            |
| Tailwind may be unused by the interface                            | global.css imports Tailwind theme/utilities, but the limited scan found no common Tailwind utility tokens in literal class attributes                                                                                           | Investigate generated CSS and dynamic classes. Remove tooling only if actual usage is absent. Do not replace the current CSS with Tailwind as a cleanup exercise.        |

### What the CSS scan establishes

The scan covered 71 style sources: Svelte style blocks and shared CSS files. It found approximately 9,095 style lines, 152 :global(...) occurrences, zero !important declarations and six hexadecimal color occurrences outside tokens.css.

A conservative text scan also found 26 groups of identical declaration blocks with at least four declarations repeated across files. These are review candidates, not 26 proven defects: selectors, cascade position, conditional context and ownership can justify identical declarations. Examples include editor inputs, card titles, headings and collection controls. No percentage of removable CSS is claimed.

Twenty declared custom properties have no static var(...) reference in the scanned application source. This is not proof they are dead: some preserve the Figma variable inventory or may be part of a public styling contract. Review them individually; do not prune the design-token source merely to lower the count.

## 1. Replace manual icon definitions

### Recommended contract

Use @iconify/svelte with IconifyIcon data imported directly from per-icon library packages. This fits the existing typed icon props in NavigationItem, SearchField, EmptyState and BottomBar and removes IconButton's need to accept arbitrary component constructors. Keep individual imports at their consumers; do not create another icon registry, forwarding barrel or application-owned collection of SVG bodies.

The existing Ant Design data imports demonstrate the pattern. For current Material Symbols artwork, verify the corresponding official per-icon package exports and compatible version before adding it. Choose library equivalents by purpose and visible state, not merely by similar names. The existing prebuilt Material Symbols components are genuine library usage and are not themselves hardcoded application icons; migrate them only as needed to finish the single shared contract.

Iconify documents that supplying icon data supports server rendering, while names resolved at runtime can render only after hydration. Its current package guidance supports per-icon data imports. Preserve local data delivery rather than replacing copied paths with API-fetched name strings. See [Iconify Svelte and SvelteKit](https://iconify.design/docs/icon-components/svelte/#sveltekit) and [official per-icon package guidance](https://iconify.design/news/2026.html#revival-of-iconify-icons-packages).

### Migration work

1. Inventory the actually used navigation, player, favorite, search, placeholder and menu icons, including filled/unfilled and play/pause states.
2. Select matching library exports and record any visible shape differences. Resolve the architecture guide's old Lucide guidance against the actual Material Symbols/Ant Design implementation before treating a collection policy as authoritative. Avoid an unrelated visual redesign.
3. Replace all 13 google-material.ts imports, the five copied icon definitions outside it, and any remaining standard icon name strings requiring runtime resolution.
4. Standardize shared icon props on the library's actual data type. Remove the any-based constructor adapter and its rendering branch after migrating its consumers. Do not replace them with assertions that silence the mismatch.
5. Delete google-material.ts once no references remain. Remove its package alias only if no other icon modules need that alias. Do not recreate the same module under a different filename.
6. Remove obsolete icon CSS corrections only after comparing library rendering at the existing control sizes and states.
7. Delete unused legacy icon assets after reference verification. Keep original Musify brand SVGs and licensing information. Vendor-generated SVG paths in node_modules or build output are expected and are not application hardcoding.

Done when standard UI icons are library imports, no standard icon paths are maintained in application TS/Svelte, shared controls use a sound icon type, and icons appear in SSR output without an Iconify API request. The standard interface controls do not receive an exception merely because their old copied paths were labeled Figma-exact.

## 2. Remove CSS that has no effect

Start with the confirmed Home and Button redundancies. These are stronger candidates than broad style extraction because their current computed values are already supplied elsewhere.

For each proposed deletion:

- Check the complete cascade, including shorthand properties, theme scope, container/media conditions, source order and interaction states.
- Compare computed styles before and after at the affected breakpoint and state.
- Delete the rule when its removal leaves the intended rendering and behavior intact; otherwise keep it or correct the actual owner.

Do not treat repeated box-sizing, min-width:0, min-height:0, overflow or native-control font declarations as automatically unnecessary. They can be required for layout or browser behavior. Do not add a global reset to eliminate these declarations without proving the change is safe for every affected region, including native authentication.

## 3. Reduce meaningful repetition

### Small, high-confidence reuse

- Consolidate the identical visually-hidden utility. Do not use display:none or visibility:hidden, which would change accessibility. The MusicContextMenu live region currently sits outside the menu container, so a theme-scoped utility must not accidentally leave its text visible.
- Let PlaylistPicker own its left/right placement. Its callers should not target .picker through :global. Keep the public placement contract narrow.
- Let GenrePill own its internal selector structure. A documented CSS custom property for the neutral hover/edit surface can preserve CSS-only interaction styling without adding JavaScript hover state.
- Reuse the exact existing neutral primitives in AlbumTrackSelection. If the repeated overlay color is intentional, give it one shared semantic owner while preserving its actual opacity; it is not interchangeable with the existing 64% modal backdrop.

### Reuse that needs verification first

- Compare the album, playlist and creation cards as complete states. Extract a shared visual frame only if it removes repeated cover/layout responsibility without merging incompatible actions or adding a matrix of flags.
- The identical editor input blocks occur in UploadEditor and ManagedSongEditor, but ManagedSongEditor currently has no observed application consumer. Classify that dormant editor first. Removing truly obsolete code is preferable to creating a shared field abstraction whose second consumer is dormant.
- Keep small, local typography or text-truncation rules when a new component or global utility would make ownership harder to follow. Repeated four-line CSS is not sufficient justification by itself.

Do not move all style blocks into external files, build a second utility framework or create one helper per CSS declaration. Shared components should own their internals; their parents should control placement and meaningful variants.

## 4. Give hardcoded geometry one owner

The menu width and height calculations need special attention because JavaScript positions an interface whose dimensions CSS also defines. Copying those numbers into a constants file would preserve two competing sources of truth.

Prefer CSS-owned dimensions and measurement of the rendered menu/picker after opening when calculating viewport placement. Recalculate only when content or viewport changes actually require it; do not add observers or continuous measurements without a concrete need. If a dimension must originate in JavaScript, pass it into CSS explicitly rather than repeating a literal.

Keep runtime left/top coordinates, range percentages and artwork URLs as runtime values. Turning every dynamic value into a generated CSS class would add unnecessary code.

Review scrollbar CSS as a policy rather than isolated declarations:

- Preserve hidden native rails and independent native scrolling for Home and NowPlayingQueue. Other regions keep the thin theme-aware scrollbar.
- The shared sheet still names .discovery and .queue-content > aside in geometry rules even though both regions now opt into hidden scrollbars. Remove branches proven exclusive to those hidden rails; preserve geometry still used by visible page scrollbars.
- Check the compact @container block around scrollbars.css:132. Its selectors put a descendant combinator before ::-webkit-scrollbar-track/thumb, unlike the attached pseudo-elements in the desktop rules. Verify and correct the intended target rather than copying the pattern.
- Retain browser fallback rules where they serve different engines. The thin standard rules and WebKit-specific geometry are not duplicates simply because both concern scrollbars.

## 5. Keep justified constants and data

| Value or source                                                        | Policy                                                                                                                                                                            |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Design tokens, font declarations, original brand artwork               | Keep one legitimate source. Reuse exact existing tokens; do not silently replace a required 15px radius with a nearby 16px token.                                                 |
| API enums, supported MIME types, identifier bounds and protocol values | Keep explicit, validated contracts. These are not data that should be fetched or guessed merely to avoid literals.                                                                |
| Page sizes and bounded collection limits                               | Name repeated values when they share one policy. Do not merge UI pagination size 8 with server collection size 100 or search size 24.                                             |
| Development fixtures                                                   | Keep clearly isolated illustrative data. isLayoutPreviewEnabled already requires dev mode and an explicit flag; verify production isolation rather than deleting useful previews. |
| Genre labels and presentation colors                                   | Keep legitimate domain/display mappings unless a supported API supplies the same authoritative data. Avoid inventing backend fields or generating arbitrary colors.               |
| Local, one-off geometry                                                | Keep it local when required by the design. A constants file or token for every number is not an improvement.                                                                      |

## Delivery order

| Phase | Priority | Scope                                                                          | Acceptance                                                                                                                                                                   |
| ----- | -------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | P0       | Iconify library migration and sound shared icon typing                         | No google-material.ts dependency or copied standard paths; SSR rendering and states verified; no runtime icon fetches.                                                       |
| B     | P1       | Confirmed Home/Button redundancies and exact existing token reuse              | Redundant declarations disappear without unintended computed-style changes.                                                                                                  |
| C     | P1       | Menu geometry ownership, picker placement and child style contracts            | No duplicated JS/CSS dimension for the same owner; menu placement and keyboard behavior remain correct; parent private-selector overrides are removed in migrated areas.     |
| D     | P2       | Accessibility utility, card/editor duplication and scrollbar cleanup           | Only proven shared responsibilities are extracted; browser-specific scrolling and accessibility remain intact.                                                               |
| E     | P2       | Legacy asset deletion, unused-token classification and Tailwind usage decision | Every removal has reference or build evidence. Unproven candidates are retained with a reason. Remove Tailwind imports/plugin/dependencies only if usage is actually absent. |

Each phase should be independently reviewable. Keep the previous refactor's uncommitted changes intact. Do not mix a library version upgrade, wholesale visual redesign and CSS cleanup into one change.

## Verification and stop condition

This planning pass changes documentation only. It does not claim to have implemented, rendered or behavior-tested the proposed cleanup. The measurements above come from static scans and targeted source inspection; duplicate and unused candidates carry the limitations described above.

During implementation:

- Check dark/light themes and existing desktop/compact sizes, particularly around 1024px. Include hover, focus-visible, active, disabled, like/unlike, play/pause and open/closed menus.
- Compare Home, player, queue, Search, Favorites, Music, Library, album cards and cover placeholders where their icons or styles change. Preserve native authentication.
- Verify initial server HTML contains the icons, hydration does not introduce missing icons, and the browser makes no requests to the Iconify API. Check the selected library's actual installed exports/types; do not assume the newest documentation matches the installed version.
- Verify keyboard menu navigation, nested Escape, focus return, filtering, selection and playback continuity after shared control changes.
- Run check, lint, meaningful tests and a production build. Run compiled smoke checks if module/configuration changes affect the server or startup. Inspect generated CSS/bundles when removing Tailwind or icon dependencies.
- Record each candidate as removed, consolidated, retained with a reason, or awaiting visual/reference evidence. Do not create artificial removals to hit a line-count target.

Stop when confirmed unnecessary code is removed and the remaining repeated or literal values have a clear owner and purpose. If a candidate has no demonstrated maintenance or correctness benefit, keeping it is an acceptable result.
