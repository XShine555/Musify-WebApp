# Figma audit and implementation evidence

Audit date: 2026-10-09. Connected file: **Musify - MusicWebApp**.

## Explore and Music refresh - 2026-11-02

Fresh design contexts, component/icon joins and screenshots were inspected for Explore desktop `44:2064`, its content `44:2066`, mobile content `441:25351`, Music desktop `349:5700`, header `349:5731`, toolbar `349:6121`, table header `349:6139`, rows `349:6166` / `349:6168`, and mobile `441:27505`. Empty states use `186:5385` and `441:27012`; the filter menu uses `I432:33350;334:19439`. Motion inventories are complete and report no animations. Figwright still warns that its plugin is older than the server, so browser verification supplements these reads.

Explore retains its 620 px desktop and 342 px mobile wrapping genre group, with 30 px neutral pills and 16 px gaps. Music now separates its two 200 x 44 px dropdowns from the 480 x 44 px song search, uses the 26 px Uploaded songs heading, and renders the 1604 x 705 px table panel. Column proportions follow the source's 128 / 266.125 / 208.375 / 208.375 / 208.375 / 208.375 / 208.375 / 168 px widths. Rows are 72 px tall, growing to 92 px for two wrapped genre lines; covers are 48 px. Author/genre pills are neutral and rounded, statuses have no background, and edit/delete controls appear on hover or keyboard focus. Existing components are reused with explicit presentation variants. Navigation and search use local Google Material icon data.

Added displays the existing API's track creation timestamp in UTC; unavailable or malformed dates stay blank. This is an uploaded-song date, never a favorite-added timestamp. Real artwork and metadata remain live content instead of being replaced with Figma samples. Editing remains a local visual state: saving existing songs and adding authors/genres stay inactive until their existing API integration is available; Cancel and Escape close the editor. Home and queue scrollbar visibility and the user's player refinements remain independent requirements.

## User-authorized brand alignment

The desktop SideBar uses `symbol-centered.svg`; the original dark/light exports remain unchanged as references. The user requested more even geometry and separation. The centered asset keeps the 36 x 27 viewBox and gradient color range, and uses four equal-width bars on a regular 5-unit pitch, centered at y=13.5, with a 5-unit gap before the separate play mark. Both themes use this shared asset because the exported theme variants have identical geometry and colors. This redraw is not claimed as an unchanged Figma export. The inspected tablet accent square remains separate.

## Discovery continuation - 2026-10-09

Figwright reconnected to Musify - MusicWebApp with one plugin session. Full contexts were obtained for Explore content 44:2066 / 141:8784, Albums management 38:2045 / 141:9151, creation 40:2525 / 141:9167 and profile 53:2782. The oversized light profile response was supplemented by full header, playlist, song and album section reads at 141:9331, 141:9339, 141:9347 and 141:9376. Search roots 136:6524 / 141:8807 were structural only; every visible header/filter/top-result/song/album/playlist/user section was subsequently inspected at full detail. Screenshots in both themes, component APIs and component/token/icon joins were consulted before implementation. Shared semantic theme tokens override name-blind raw-value matches.

The ambiguous Playlist/Card mapping to PlaylistEditor was rejected after checking responsibilities: PlaylistGallery renders the inspected cards. AlbumGallery, GenrePill and AlbumSongTable implement the unmapped components. SearchOverview reuses SongResults, AlbumGallery, PlaylistGallery, CoverImage and Button; profile reuses the same galleries/cards. Iconify Plus and Search use local data, without remote icon requests. The hidden decorative cover shapes remain hidden. No static photographic asset was supplied by these sections; real artwork remains behind the authenticated proxy.

Chrome reviewed all five new screens at 1920 x 1080 in dark/light themes with no page errors. Explore preserves a 540 px wrapping genre group; collection cards preserve 205 x 282 px bounds with 185 px covers; the profile header preserves 196 px height and a 148 px initials avatar. Creation preserves its 430 px details column, 260 px cover, 382 x 46 px title input, 382 x 88 px description, 24 px column gap and two 352 px song panels. Three song rows plus their 45 px header fit the 249 px independently scrollable table viewport. There is no inferred mobile layout.

Authenticated Chrome with simulated API/storage checked draft Add/Remove selection, creation and direct credential-free cover transfer, refreshed Albums, follow/unfollow and profile/CreatedSongs navigation in both themes. tests preserve large IDs, ownership, completed-only songs, public playlist visibility, upstream failures and uncertain mutation locking. These checks are not real API, storage or Zitadel validation. Missing rankings, role/count/artist labels, unsupported genre enum values and additional category/detail screens are recorded in [PendingWork.md](../PendingWork.md). Motion reads still return METHOD_NOT_FOUND and the plugin 0.5.0/server 0.6.0 warning remains.

## Historical Explore inspection blocker - 2026-10-09

Explore dark page `44:2063` and light page `141:8781` are known from the earlier inventory. Their composition has not yet been inspected. The current `get_pages` request timed out, and Figwright `ping` reported `connectedCount: 0`, no routed file and no plugin. The server is reachable, but the Figma plugin must reconnect before scoped full contexts and screenshots can be obtained. No Explore page or visual section has been implemented from the inventory alone.

Independent source inspection confirmed track name/genre filters, album title filters, and populated genre counts. Tracks and albums use creation-date ordering; album recent results use listening history. These operations must be mapped to actual inspected sections rather than presented as an invented popularity ranking. See the current phase in [PendingWork.md](../PendingWork.md) for the API findings and delivery condition.

## Music and CreatedSongs implementation

The implemented scope is Music management `13:973` / `141:8989` and CreatedSongs content `55:3990` / `141:9389`. Full contexts, component contracts, component/token/icon joins and screenshots were obtained before edits. CreatedSongs exceeded the context budget; the structural response was supplemented with full card contexts `55:4010` / `141:9395`, link contexts `55:4307` / `141:9390`, and count contexts `55:4008` / `141:9393`. Existing `Button`, `SearchField`, `CoverImage`, `SongResults`, theme tokens and persistent player are reused. The low-confidence Music/SongRow → SongResults suggestion was rejected because a grid card does not implement the management columns; `ManagedSongTable` implements that responsibility.

Chrome at 1920 × 1080 measured the management surface at 1604 × 737 px, the table header at 1556 × 45 px, rows at 80 px, and covers at 42 × 42 px. The table preserves its inspected column widths with native horizontal overflow at narrower widths; no new mobile layout is claimed. CreatedSongs renders four 389 × 88 px cards per row with 16 px gaps and 64 px covers, with the first card at x278/y189. Both themes were visually reviewed. Iconify Hash, Search and ChevronDown use local icon data; library paths remain substitutions. Source brand artwork remains unchanged and dynamic covers use the existing authenticated gateway.

Browser checks passed local search, processing filters, theme-preserving Upload navigation, source geometry and disabled illustrative playback in both themes, with no page errors. The initial harness expected an explicit `?theme=dark` after navigation even though dark is the default; the corrected pathname/theme check passed. Unit checks cover complete pagination, exact large IDs, ownership filtering, malformed records, later-page failures, actual creator lookup and completed-only publication. Compiled-server checks verify authenticated SSR, private caching, no serialized credentials, rejection of anonymous routes, and exclusion of foreign/unprocessed songs from CreatedSongs. These are simulated-service checks; real API/Zitadel/audio validation remains pending.

The source exposes only Processed, Queued and Errors badges. The distinct API Processing state remains plain text; the expanded status picker is native until a designed variant exists. The current DTO lacks album association, so no album is inferred. Edit is inactive because backend updates are unavailable. The Delete button is inspected, but its asynchronous pending/result and confirmation interaction remains unimplemented. Profile and incoming CreatedSongs navigation are pending; no substitute links or profile page were invented. Motion calls on both roots still return `METHOD_NOT_FOUND`, and the plugin version warning remains unresolved.

An additional authenticated Chrome check with a simulated API passed both themes, local real-response search, disabled pending/processing songs, the completed-song stream request from each screen, and a single persistent native Audio instance across client navigation to Upload. The API deliberately rejected streaming, so this verifies wiring and lifecycle rather than successful real audio delivery. Its first assertion incorrectly assumed the final concurrent request would be the stream rather than a cover; filtering the request log to stream requests corrected the harness and passed. Baselines were saved for the management header/table, creator card and count under `.figwright/snapshots/`.

## SideBar and theme color review

Fresh full contexts and screenshots were inspected for SideBar `11:440`, the dark Home instance `11:441`, the light Home instance `141:6756`, and the tablet component `63:3492`. The desktop navigation groups now follow the source: Home, Explore, Music, and Albums precede the first divider; Your library and Favorites follow it. The Your library label is consistent across routes. Music uses the local Iconify upload icon to represent `Icon/UploadMusic`; Albums uses copy-plus for `Icon/CreateAlbum`. Their purposes match the design, while Iconify paths remain substitutions rather than exact copies of custom artwork.

Chrome at 1920 × 1080 confirmed navigation row positions of 78, 130, 182, 234, 295, and 347 px, with dividers at 286 and 399 px. The 44 px rows and existing brand geometry are retained. The playlist list retains the 16 px gap of the actual Home instance; the main component's 12 px gap does not override that instance. At a 1024 px viewport, the existing 80 px tablet rail retains Home, Explore, Your library, Favorites, and Search, including the active Library destination.

All 21 semantic color variables in each theme were compared with fresh Figma variable definitions and the computed browser values on Home, Library, Favorites, Search, and Upload. No value differences were found; this review does not change the palette. Visible fallback cover backgrounds on those routes also match `Bg/ImagePlaceHolder`:

| Figma variable          | CSS token                               | Dark      | Light     |
| ----------------------- | --------------------------------------- | --------- | --------- |
| `Bg/ImagePlaceHolder`   | `--musify-color-bg-image-placeholder`   | `#222227` | `#E9E9E9` |
| `Cover/PlaceholderBlue` | `--musify-color-cover-placeholder-blue` | `#A0C8E6` | `#D0D0D0` |

These variables have distinct purposes. Bind each element to its inspected Figma variable rather than substituting PlaceholderBlue for ImagePlaceHolder based on its name. Real artwork replaces the fallback where available. Existing Home and queue scrollbar exceptions remain in effect.

## Latest continuation: playlist editing and song removal

The user's instruction to complete the next phase authorizes reuse of the creation modal for editing with prefilled values and Edit playlist / Save changes labels. Its geometry and existing controls are retained; no separate editing layout is invented. The visible Edit action is enabled for owners, and illustrative mode can inspect the form without saving. Removal is enabled only for owned real playlists and uses the existing SongTable action.

Scoped searches found no song-selection/addition flow in Library `44:2364`, Library - Light `141:9222`, Music `13:970`, Music - Light `141:8986`, CreatedSongs `55:3987`, and CreatedSongs - Light `141:9386`. Component and Search playlist-name searches likewise found collection displays rather than an addition picker. Addition remains a reported design gap, not an unsupported-backend claim. The existing add/remove handlers were inspected; no backend files were changed.

Authenticated Chrome checks with simulated services verified prefilled metadata and saves in both themes, refreshed detail and SideBar names, native description-clear validation, submission locking, and prevented Escape while saving. Cover replacement reserved exact bytes and performed a direct credential-free transfer. A separate completed browser check lost the DELETE confirmation after commit, reconciled the collection to one remaining song, refreshed count/duration, sent no second DELETE, and preserved the same playing native audio source and advancing position. The test observes the persistent Audio instance, which is intentionally outside the document tree. No page errors occurred. The earlier harness attempt incorrectly looked for a DOM audio element; the corrected check passed.

All 80 unit tests, type diagnostics, and compiled-server permission/origin checks pass. Real API, storage and Zitadel verification remains pending. Earlier sections below are historical and do not override this continuation or the pending-work register.

## Latest continuation: Upload and Library

Figwright connection reads now succeed. Upload's three dark source frames are `13:1638` (load), `29:315` (review) and `29:349` (local edit); light counterparts are `141:9055`, `141:9086` and `141:9117`. Screenshots were inspected, with full scoped grounding for the header, drop zone, full/compact review rows, status badges and editor. Hidden legacy/progress/validation layers were not implemented. Existing Button, shell and local Iconify assets were reused, and the token join resolved all 115 existing tokens.

The local editor preserves the grounded 500 × 564 px panel, 400 × 226 px fields, 136 px cover and 42 px genre field. Chrome confirmed those sizes after correcting scoped box sizing. A two-song authenticated mock batch performed four direct storage PUTs, sent exact byte sizes, omitted storage credentials, confirmed both creations and disabled existing-track editing. Both themes render; tests cover permission/origin checks, metadata incompatibilities, invalid reservations, interrupted transfers, uncertain confirmation, disposal and illustrative-mode guards. This is simulated integration evidence, not real-service validation.

The source does not ground an expanded genre selector, explicit switch-on appearance, custom failure/retry interface, drag-over state or mobile layout. A native selector occupies the existing Add slot; the switch exposes state through ARIA/title while preserving the grounded appearance. Failure diagnostics use native title and accessible text. No additional visual states are invented. Uploaded reflects successful creation; processing completion is separate.

Library dark `44:2365` and light `141:9223` screenshots and scoped header/gallery context were read. Gallery cards use 205 × 282 px bounds, 185 px covers, 10 px top/side padding, 40 px bottom padding and 16 px horizontal gaps, unlike Home's 258 px cards. The dark create-playlist modal `46:2693` is 840 × 520 px and was inspected at full detail. Detail frame `46:2721` is identified but not yet fully grounded or implemented. Library remains the next implementation phase.

Upload and Library motion reads return `METHOD_NOT_FOUND`; no claim of motion completeness is made. Plugin 0.5.0/server 0.6.0 warnings still apply. Historical notes below describe earlier states and do not override this continuation or the current delivery plan.

## Next screen inspection: Library

The next catalog/personal-area step is Library and supported playlist navigation. Existing contract operations were verified for playlist listing/detail/tracks, creation, update, deletion, track membership, covers, and cover upload reservation. No backend changes are authorized. A playlist detail screen still needs separate design evidence; the Favorites design does not authorize copying it into a new destination.

The latest Figwright health check recognizes one session in Musify - MusicWebApp (Home), but searches on Library `44:2364` and Library - Light `141:9222`, a full context read, and page navigation all fail with connection errors. No Library source measurements or screenshot were obtained, so no screen implementation is claimed. Plugin reconnection is required to continue this visual work.

## Partial Favorites implementation

Verification: 55 unit tests, Svelte diagnostics, formatting, production build, and compiled smoke checks pass. A browser with an authenticated simulated API verified full pagination, local filtering with unchanged totals, removal through one toggle, membership refresh, and empty unsupported album cells without JavaScript errors. The development preview verified guarded illustrative actions and filtering in dark/light themes. Real API, Zitadel, and gateway verification remain pending.

Frame `53:411` supplied the root section plan and screenshot. Full reads of `53:433` (header), `53:414` (songs panel), and `53:424` (SongRow) ground the implementation. Header and panel have no auto-layout; their fixed geometry is retained, while the row title fills remaining width beside fixed metadata columns. Existing theme tokens are reused. Button/Primary - Medium maps to Button and adds a medium size; SearchField adds the panel's compact variant. SongTable uses native table semantics and Iconify Hash. Hidden cover artwork stays hidden.

The user approved implementing only existing API capabilities. Favorites supports complete paginated collection reads, duration/count, local search, playback, and removing favorites. Album and Added remain blank: `/likes` exposes neither album association nor like timestamp. Track `createdAt` is not used as a favorite timestamp. Development fixtures retain source song titles and durations but never reach the API.

Figwright reports plugin 0.5.0 versus server 0.6.0, so reads remain flagged unverified. The light frame read lost its connection; independent light-source and motion verification remain pending. No new responsive or error-state design is claimed.

## Partial Home integration update

Search - AllSongs is now implemented at `/search`. Dark frame `55:3601` and light frame `141:8818` were inspected, including full header/filter/card context, container/row layout, all source song text, token joins, and screenshots. TopBar and its local Iconify icons are reused; the new music card grid uses existing tokens and CoverImage. Cards were verified in Chrome at 389 × 88 px with the first row at y = 343 on a 1920 × 1080 viewport, in both themes. The shared shell's existing icon/label/avatar differences are outside this screen-specific verification and are not silently corrected. Search - All mixed results and the other category destinations are not implemented; their filters remain visible and inactive. No loading, retry, empty, mobile, or error design was invented. The 17 px artist line height is an unbound source measurement; existing named tokens cover the remaining card/header/filter styles.

The Figwright plugin still reports version 0.5.0 against server 0.6.0. Reconnection restored design reads, but `get_motion_context` still returns `METHOD_NOT_FOUND`; animation completeness remains unverified. The source card baseline is saved under `.figwright/snapshots/55-3630.json`. Browser checks also verified pagination, changed queries, empty data, and persistent native audio across Home/search with simulated services. Real service verification remains pending.

Later user clarification supersedes the separate-preview approach: continue completing the existing Home at port 5184. The launcher now runs SvelteKit against the actual Home route and persistent layout. Its explicit development fixture mode retains the complete layout without a session, and keeps the illustrative featured section while supported sections switch to real API data after authentication. The old standalone preview implementation was removed. Sample metadata can be selected, but no sample ID requests a stream or records a listen. Production ignores the fixture flag and still requires authentication.

The user approved a partial functional Home and explicitly requested preserving the complete illustrative layout for review. The authenticated product root now renders API statistics, history, mixes, and playlists with private artwork and persistent native playback. Unsupported navigation and actions remain visible but inactive. The complete sample layout, including FeaturedPlaylist, remains in the actual SvelteKit Home's explicit development fixture mode on port 5184; production does not choose an arbitrary featured playlist or substitute fake music/statistics.

Existing section components and the user-reviewed preview composition are reused. No new page design, artwork, paused/muted icon, or custom error/loading state was invented. Native disabled/pressed semantics support the approved partial delivery. Failed cover requests retain the existing plain cover surface. Both Home and queue scrollbars remain hidden with separate scroll regions.

Compiled-server tests checked authenticated rendering, sample-data exclusion, private artwork and token handling. Chrome verified hydration, recent/mix audio playback, pause, mute, disabled destinations, missing-image fallback, hidden scrollbars, and preservation of the complete preview against simulated services and local HTTP Range media. Real API, AAC gateway, and Zitadel verification remain pending configuration/service availability. Earlier preparation notes below describe their historical stage; their unmounted-root statements are superseded by this update.

## Evidence quality

### Follow-up progress

The architecture follow-up obtained full context and a screenshot for SideBar `11:441`, component property contracts, and a fresh read of all 115 variables. The plugin version warning still applies. These reads improve section evidence without establishing whole-screen or browser fidelity.

`src/lib/theme/tokens.css` now contains the returned primitive, layout, typography, and semantic color variables in one file. CSS names follow the full Figma variable names with a `--musify-` prefix, lowercase words, and hyphens for path separators and camel-case boundaries. No abbreviations or renamed purposes are introduced: `Spacing/ExtraSmall` becomes `--musify-spacing-extra-small`, and `Spacing/Compact` becomes `--musify-spacing-compact`. Alias relationships and values are preserved. Existing Figma web-syntax hints in the inventory below describe the design file and can differ from the project's full-name convention. Dark and light colors use explicit `[data-theme='dark']` and `[data-theme='light']` scopes. Font-style strings retain Figma's names and must not be used directly as CSS font-weight values.

The token file is prepared for the future designed layout and is not imported into the scaffold or basic authentication page. No global reset, themed login page, or additional screen has been introduced. The isolated shared controls have since been rendered with the installed font and exported assets; full-page verification remains pending.

### Component contracts returned

Token naming keeps `sidebar` and `placeholder` as complete words, including when the original Figma name uses internal capitalization (`SideBar`, `PlaceHolder`).

| Figma component           | Node ID   | Returned contract                                            | Planned ownership                                         |
| ------------------------- | --------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| NavigationItem            | `8:172`   | Text label; State: Active or Default                         | `src/lib/`                                                |
| Button                    | `8:8`     | Text label; Style: Primary or Secondary; State: Default only | `src/lib/`                                                |
| Switch/PlaylistVisibility | `46:2692` | Component set found; property inspection pending             | Feature-specific presentation; placement after inspection |
| UploadStatus              | `20:355`  | Component set found; property inspection pending             | Upload presentation                                       |
| SongStatus                | `22:911`  | Component set found; property inspection pending             | Shared music presentation if actual reuse is confirmed    |

The SideBar component map was scoped to WebApp and returned no reusable implementations for SideBar, NavigationItem, House, or Compass. The initial token map likewise found no existing token source in this independent project. No fuzzy or unverified override map has been committed.

Button hover, disabled, loading, and error variants were not returned by its property API. Report these missing design states rather than inventing them. Navigation icons and the brand symbol require actual exports; the SideBar includes a 799 px bottom-padding value from its large frame that must be inspected against other layout variants before treating it as a general rule.

Figwright server 0.6.0 is connected to plugin 0.5.0. The tool explicitly marks these reads as unverified because the plugin is outdated. Page inventory, local styles, and variables were returned; detailed reads also encountered intermittent connection errors. Treat the inventory below as discovery evidence, not as approval to implement uninspected screens.

`get_design_context` requires a frame or layer ID, not a page ID. Find the target frame within its page before requesting full context. Obtain the frame screenshot, full section context, assets, and relevant component variants before implementing visual code. Do not derive measurements from screenshots or page names.

The file did not return a file key or URL. No designs were modified.

## Design gaps

- No login/register page appears in the returned page inventory. The approved exception is the basic native HTML page at `/auth`, without custom styles. Registration uses the existing Zitadel flow.
- No mobile-specific page appears in the returned inventory. Do not invent a mobile layout; report the gap and leave its custom implementation pending.
- Loading, empty, error, disabled, and interaction states must be checked on actual frames and component variants. Their absence from this page list is not proof that they do not exist.
- Motion inspection previously returned `METHOD_NOT_FOUND`; absence of motion has not been established.
- Screens with missing or incomplete frame context remain pending; do not substitute improvised designs.

## Page inventory

| Page                      | Page ID    | Inspection status                              |
| ------------------------- | ---------- | ---------------------------------------------- |
| Fundamentals              | `8:2`      | Page inventory only; frame inspection required |
| Components                | `8:3`      | Page inventory only; frame inspection required |
| Home                      | `0:1`      | Page inventory only; frame inspection required |
| Home - Tablet             | `64:3552`  | Page inventory only; frame inspection required |
| Explore                   | `44:2063`  | Page inventory only; frame inspection required |
| Search                    | `55:3111`  | Page inventory only; frame inspection required |
| Search - AllSongs         | `55:3600`  | Page inventory only; frame inspection required |
| Music                     | `13:970`   | Page inventory only; frame inspection required |
| UploadSongs               | `13:1637`  | Page inventory only; frame inspection required |
| Albums                    | `38:2042`  | Page inventory only; frame inspection required |
| Library                   | `44:2364`  | Page inventory only; frame inspection required |
| Favorites                 | `53:662`   | Page inventory only; frame inspection required |
| UserProfile               | `53:2779`  | Page inventory only; frame inspection required |
| CreatedSongs              | `55:3987`  | Page inventory only; frame inspection required |
| Home - Light              | `141:6745` | Page inventory only; frame inspection required |
| Fundamentals - Light      | `141:7638` | Page inventory only; frame inspection required |
| Components - Light        | `141:7682` | Page inventory only; frame inspection required |
| Home - Tablet - Light     | `141:8769` | Page inventory only; frame inspection required |
| Explore - Light           | `141:8781` | Page inventory only; frame inspection required |
| Search - Light            | `141:8804` | Page inventory only; frame inspection required |
| Search - AllSongs - Light | `141:8817` | Page inventory only; frame inspection required |
| Music - Light             | `141:8986` | Page inventory only; frame inspection required |
| UploadSongs - Light       | `141:9054` | Page inventory only; frame inspection required |
| Albums - Light            | `141:9148` | Page inventory only; frame inspection required |
| Library - Light           | `141:9222` | Page inventory only; frame inspection required |
| Favorites - Light         | `141:9294` | Page inventory only; frame inspection required |
| UserProfile - Light       | `141:9327` | Page inventory only; frame inspection required |
| CreatedSongs - Light      | `141:9386` | Page inventory only; frame inspection required |

## Identified Home frames

A name search on the Home page returned these root frames:

| Frame                                           | Node ID    | Dimensions  |
| ----------------------------------------------- | ---------- | ----------- |
| Musify/DesktopXl - HomeWithScroll - 1920x2000   | `11:112`   | 1920 × 2000 |
| Musify/DesktopXl - HomeWithoutQueue - 1920x2000 | `131:3481` | 1920 × 2000 |

The earlier audit reviewed Home `11:112` and Hero `11:423`, SideBar `11:441`, TopBar `11:488`, PlayerBar `11:537`, and NowPlayingQueue `11:504`. Reconfirm current section context and exports before implementing them. The tablet frame lookup failed during this audit, so no new tablet dimensions or behavior are asserted.

## Returned variable collections

- **Musify / Primitives**: 12 variables; modes: Value.
- **Musify / Color**: 21 variables; modes: Dark.
- **Musify / Layout**: 26 variables; modes: Value.
- **Musify / Typography**: 35 variables; modes: Mode 1.
- **Musify / Color/Light**: 21 variables; modes: Mode 1.

Dark and light semantic colors live in separate collections with matching variable names. Do not collapse same-named variables by name alone: collection and variable IDs identify their theme. Preserve aliases to primitives when implementing tokens. The light accent differs from the dark accent.

### Semantic colors

The following table resolves aliases for inspection only. It is not a verified code-token mapping.

| Figma variable                | Dark      | Light     |
| ----------------------------- | --------- | --------- |
| `Color/Bg/Base`               | `#050506` | `#FFFFFF` |
| `Color/Bg/SideBar`            | `#0A0A0C` | `#FFFFFF` |
| `Color/Bg/Player`             | `#0A0A0C` | `#FAFAFA` |
| `Color/Bg/Surface`            | `#101012` | `#F6F6F6` |
| `Color/Bg/Raised`             | `#161619` | `#E8E8E8` |
| `Color/Text/Primary`          | `#DEDFD9` | `#1A1A1A` |
| `Color/Text/Secondary`        | `#9DA7A3` | `#595959` |
| `Color/Text/OnAccent`         | `#050506` | `#FFFFFF` |
| `Color/Accent/Primary`        | `#419C7C` | `#237A5A` |
| `Color/Accent/Soft`           | `#E8FFA8` | `#E3F2EB` |
| `Color/Border/Subtle`         | `#2A2A30` | `#D4D4D4` |
| `Color/Icon/Primary`          | `#F7F8F4` | `#262626` |
| `Color/Icon/Secondary`        | `#9DA7A3` | `#666666` |
| `Color/Icon/Accent`           | `#419C7C` | `#237A5A` |
| `Color/Status/Queued`         | `#F5C568` | `#8A5A00` |
| `Color/Status/Error`          | `#FA9E99` | `#B42318` |
| `Color/Status/Processed`      | `#5AD89C` | `#217346` |
| `Color/cover/PlaceHolderBlue` | `#A0C8E6` | `#D0D0D0` |
| `Color/Bg/ImagePlaceHolder`   | `#222227` | `#E9E9E9` |
| `Color/Bg/Hover`              | `#161619` | `#E7E7E7` |
| `Color/Bg/Elevated`           | `#2A2A30` | `#EBEBEB` |

### Typography styles

| Style              | Font             | Size  | Line height | Letter spacing |
| ------------------ | ---------------- | ----- | ----------- | -------------- |
| Display/Hero       | DM Sans SemiBold | 38 px | 44 px       | -0.8 px        |
| Heading/Large      | DM Sans SemiBold | 26 px | 32 px       | -0.4 px        |
| Heading/Medium     | DM Sans SemiBold | 22 px | 28 px       | -0.2 px        |
| Heading/Small      | DM Sans SemiBold | 18 px | 24 px       | 0 px           |
| Body/Medium        | DM Sans Regular  | 16 px | 24 px       | 0 px           |
| Body/Small         | DM Sans Regular  | 14 px | 20 px       | 0 px           |
| Label/Medium       | DM Sans Medium   | 13 px | 18 px       | 0 px           |
| Label/Small        | DM Sans Medium   | 11 px | 16 px       | 0.4 px         |
| Navigation/Active  | DM Sans Medium   | 15 px | 20 px       | 0 px           |
| Navigation/Default | DM Sans Medium   | 15 px | 20 px       | 0 px           |
| Card/Title         | DM Sans Medium   | 15 px | 21 px       | 0 px           |
| Caption/Small      | DM Sans Regular  | 11 px | 16 px       | 0 px           |
| Link/Medium        | DM Sans Medium   | 13 px | 18 px       | 0 px           |

DM Sans is now self-hosted from the official Google Fonts source with its SIL OFL license. See the font asset README for provenance and checksum. Browser verification waited for font loading before comparing the first components.

### Layout variables

| Figma variable                | Value   | Existing Figma web syntax                    |
| ----------------------------- | ------- | -------------------------------------------- |
| `Spacing/ExtraExtraSmall`     | 4 px    | `var(--musify-spacing-2xs)`                  |
| `Spacing/ExtraSmall`          | 8 px    | `var(--musify-spacing-xs)`                   |
| `Spacing/Small`               | 12 px   | `var(--musify-spacing-sm)`                   |
| `Spacing/Medium`              | 16 px   | `var(--musify-spacing-md)`                   |
| `Spacing/Large`               | 24 px   | `var(--musify-spacing-lg)`                   |
| `Spacing/ExtraLarge`          | 32 px   | `var(--musify-spacing-xl)`                   |
| `Spacing/ExtraExtraLarge`     | 48 px   | `var(--musify-spacing-2xl)`                  |
| `Radius/Small`                | 8 px    | `var(--musify-radius-sm)`                    |
| `Radius/Medium`               | 12 px   | `var(--musify-radius-md)`                    |
| `Radius/Large`                | 16 px   | `var(--musify-radius-lg)`                    |
| `Radius/ExtraLarge`           | 22 px   | `var(--musify-radius-xl)`                    |
| `Radius/FullyRounded`         | 1000 px | `var(--musify-radius-full)`                  |
| `Spacing/Compact`             | 10 px   | `var(--musify-spacing-nav-vertical)`         |
| `Spacing/Badge/Vertical`      | 7 px    | `var(--musify-spacing-badge-vertical)`       |
| `Table/HeaderHeight`          | 45 px   | `Not defined in Figma`                       |
| `Table/RowHeight`             | 68 px   | `Not defined in Figma`                       |
| `Table/RowGap`                | 0 px    | `Not defined in Figma`                       |
| `Table/Playlist/HeaderHeight` | 40 px   | `var(--musify-table-playlist-header-height)` |
| `Spacing/None`                | 0 px    | `Not defined in Figma`                       |
| `Spacing/Minimal`             | 2 px    | `Not defined in Figma`                       |
| `Spacing/ExtraLargePlus`      | 40 px   | `Not defined in Figma`                       |
| `Spacing/TripleExtraLarge`    | 64 px   | `Not defined in Figma`                       |
| `Spacing/QuadrupleExtraLarge` | 80 px   | `Not defined in Figma`                       |
| `Spacing/QuintupleExtraLarge` | 96 px   | `Not defined in Figma`                       |
| `Spacing/IconButtonInset`     | 9 px    | `Not defined in Figma`                       |
| `Table/ComfortableRowHeight`  | 80 px   | `Not defined in Figma`                       |

These values describe available tokens, not automatic dimensions for every component. Use the bindings and layout properties of the actual target node.

### Effects

- **Elevation/Soft**: DROP_SHADOW, offset 0/8 px, blur 20 px, spread 0 px, opacity 18%.
- **Elevation/Floating**: DROP_SHADOW, offset 0/18 px, blur 44 px, spread 0 px, opacity 28%.

## Next implementation step

Shared controls and the reusable shell sections are implemented. The user-selected Iconify policy below supersedes the earlier requirement to export standard SideBar icons. Continue with complete Home composition and actual route/data integration; the layout components have been verified in isolation. Obtain full context, contracts, variants, screenshots, and motion coverage before implementing each new section. This inventory must not be used as an override map.

## First reusable components — 2026-10-09

| Component      | Dark source                                  | Light source                                             | Implementation                                    |
| -------------- | -------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------- |
| Button         | Set `8:8`, primary `8:4`, secondary `8:6`    | Set `141:8584`, primary `141:8585`, secondary `141:8587` | `src/lib/components/ui/Button.svelte`             |
| NavigationItem | Set `8:172`, active `8:164`, default `8:168` | Set `141:8577`, active `141:8578`, default `141:8581`    | `src/lib/components/layout/NavigationItem.svelte` |

Actual House SVGs were initially exported from `8:165`, `8:169`, `141:8579`, and `141:8582`, retaining their original paths and colors. That first implementation supplied a state/theme-specific asset. The later Iconify migration below supersedes this implementation strategy while retaining the exports as reference evidence.

Full contexts confirm 44 px height, Button padding 12/24 px and fully rounded corners, and NavigationItem padding 10/16 px with a 12 px gap and radius. Browser measurements were 113.71875 × 44 px for “Listen now” (Figma reports a rounded 114 × 44 px), and 208 × 44 px for navigation in the inspected container. Dark/light backgrounds and text colors matched the context and token values. Screenshots were visually reviewed with the actual font and icons. Transparent default navigation screenshots report cropped painted bounds of 106 px; the context's 208 px layout width remains authoritative.

The temporary Chrome harness also verified keyboard button activation, active-link semantics, native hrefs, loaded SVGs, disabled semantics, and explicit versus accidental form submission. It reported no browser errors and was removed afterward. No demo page or additional product route was created.

Only Primary/Secondary Default button variants and Active/Default navigation variants were returned. Missing hover, loading, and disabled visual states remain pending. Native focus and disabled behavior are retained. Motion inspection of both dark roots returned `METHOD_NOT_FOUND`; no animation was inferred. The plugin compatibility warning still prevents claiming complete Figma coverage.

## Remaining shared controls — 2026-10-09

Full context and screenshots were obtained for dark TopBar `11:488` and PlayerBar `11:537`, light TopBar `141:8499` and PlayerBar `141:8468`, and the queue close control in `11:504` / `141:8271`. TopBar and PlayerBar have no returned component-property variants; child frames are the source for the extracted controls.

| Control                       | Dark source                           | Light source                      | Implementation                               |
| ----------------------------- | ------------------------------------- | --------------------------------- | -------------------------------------------- |
| Search field                  | `I11:488;11:141`                      | `141:8503`                        | `ui/SearchField.svelte`                      |
| Notification button           | `I11:488;110:5118`                    | `141:8506`                        | `ui/IconButton.svelte`, notification variant |
| Initials avatar               | `I11:488;110:5247`                    | `141:8508`                        | `ui/Avatar.svelte`                           |
| Accent play control           | `I11:537;110:6092`                    | `141:8479`                        | `ui/IconButton.svelte`, play variant         |
| Inline playback/queue actions | Icon children of the player and queue | Corresponding light icon children | `ui/IconButton.svelte`, inline variant       |
| Progress range                | `I11:537;110:6094`                    | `141:8486`                        | `ui/RangeSlider.svelte`, progress variant    |
| Volume range                  | `I11:537;110:6098`                    | `141:8494`                        | `ui/RangeSlider.svelte`, volume variant      |

The SearchField uses its frame's 46 px height, 23 px radius, horizontal padding 16 px, vertical padding 12 px, and gap 12 px. Its inner font is DM Sans Regular, 14/20 px. The icon's 24 px box is centered in the fixed-height frame, as in Figma. Avatar preserves the 42 px circle, 12 px inset, and Medium 13/18 px typography. The play control preserves the 48 px accent circle; neutral icon controls preserve their 24 px geometry. These heights and radii are local literals because no bound size/radius variable was returned; existing spacing and color bindings use the corresponding full-name tokens.

Both ranges use a 4 px track with 2 px corners. Progress has an accent fill and 12 px thumb; volume has a primary-text fill and no visible thumb. The width belongs to the parent. The browser harness reproduced the source's 272 px progress track with 114 px fill and 115 px volume track with 77 px fill. Range fill depends on actual value and bounds, rather than retaining mock progress. Native range semantics remain keyboard- and pointer-accessible.

The temporary Chrome verification rendered both themes, reviewed screenshots, and checked every exported icon plus both brand symbols for non-empty loaded assets and intrinsic dimensions. It verified search value binding, shared parent updates, keyboard range increments and endpoints, pointer midpoint seeking, fractional steps with a nonzero minimum, icon-button keyboard activation, disabled semantics, and explicit versus accidental form submission. No browser errors were reported. The harness was removed; no product preview route was added.

There are now 28 original control-icon SVGs (including the four previous House exports) and two original brand-symbol SVGs. Their provenance is recorded alongside the assets. Figma rounds exported SVG viewport dimensions: the notification artwork occupies its original fractional geometry inside a 24 px root, and the 36 × 26.64 px symbol exports to 36 × 27 px.

Nested SideBar instance-icon exports failed with connection errors during the original export workflow. The user subsequently selected Iconify, as documented below. Motion reads for search, notifications, avatar, play, progress, and volume returned `METHOD_NOT_FOUND`. Missing paused, muted, toggle, hover, loading, and disabled visual states remain pending rather than fabricated. No actual search request, notification feed, or audio lifecycle is implemented by these presentation controls.

## Iconify and application layout — 2026-10-09

The user prefers Iconify for interface icons. `AGENTS.md` and the architecture guide now make that preference explicit. NavigationItem, IconButton, and SearchField accept local `IconifyIcon` data and use theme colors; none requires a separate SVG for each color/state. The outline collection is Lucide. Filled Play uses MDI Play, matching the source's filled-triangle intent. The package imports are per icon, not a complete JSON collection. Custom brand symbols remain original assets.

The library icon paths differ from some customized Figma paths, notably navigation/library and playback symbols. This is a documented consequence of the selected library strategy, not a claim of pixel-identical artwork. The inspected 24 px geometry, semantic purpose, 1.8 px outline strokes, placement, and dark/light colors are retained. No new missing visual state was invented.

Full context and screenshots were reviewed for desktop SideBar `11:440`, TopBar `11:487`, PlayerBar `11:536`, queue `11:503`, tablet SideBar `63:3492`, TopBar `63:3433`, and PlayerBar `63:3448`, plus the corresponding previously inspected light sections. The Home instance `11:441` overrides playlist-row gaps to 16 px; the implementation follows that instance rather than the main component's 12 px gap. Tablet shows Home, Explore, Library, Favorites, and Search icons; Music/albums labels and playlists are absent from that variant. Its source brand is a plain 33 px accent square with 10 px corners; no new tablet logo has been invented.

AppShell, SideBar, TopBar, PlayerBar, and NowPlayingQueue are now reusable components with explicit props/snippets and responsibilities. AppShell preserves the viewport frame, 240/80 px navigation widths, 94 px header, 96 px player, and independently scrollable main content. Its 1024 px container-query threshold is an implementation choice based on the inspected tablet width. There is no inferred mobile layout. The queue is 285 px wide and, with the source's six upcoming rows, measures 817 px high.

The temporary Chrome harness verified desktop and tablet in both themes, the main-content scroll boundary, persistent player position, active-link semantics, bound search query, playback/notification callbacks, numeric seek and volume callbacks, and queue close/reopen behavior. All local Iconify data rendered in server-generated HTML as well as after hydration. No external icon requests or browser errors were recorded. A CSS stroke check confirmed 1.8 px despite Lucide's internal 2 px declaration. Screenshots of the header, player, queue, and responsive shell were reviewed. The test harness used source sample text only for verification and is removed afterward.

The progress fill follows actual position/duration rather than the source's independent static bar length. Dynamic artwork remains a prop; the plain cover surfaces shown in the source remain available when artwork is absent. Native focus behavior remains visible. Motion reads for desktop and tablet roots still returned `METHOD_NOT_FOUND`.

These components are not yet mounted on a product route: complete Home composition, real catalog data, search routing, playback lifecycle, and real OIDC/api validation remain separate work. No unimplemented product link is exposed by a partial new page. Historical exported icons remain reference assets and are not imported by the current controls.

Existing authentication and API infrastructure can be validated independently when its configuration and services become available.

## Library and playlist management — 2026-10-09

Full context and screenshots were inspected for dark Library `44:2367`, creation form `46:2693`, playlist header `46:3192`, songs `46:2895`, and visibility variants `46:2692`. The corresponding light sections are `141:9225`, `141:9239`, `141:9262`, and `141:9272`. Component APIs and component/token/icon joins were consulted. Existing shell, controls, cover delivery, and SongTable are reused. Hash and Search use local Iconify Lucide data, following the user's icon preference.

Library cards preserve 205 × 282 px bounds, 185 px covers, 16 px gallery gap, and source typography. The creation dialog measures 840 × 520 px in Chrome in both themes; its inputs measure 512 × 44 px and textarea 512 × 124 px. The native dialog supplies default modality, focus containment, and backdrop because no custom overlay design was supplied. Private/public switch appearances are grounded separately, including the white private thumb in the light theme. The light Delete text override is `#B42318`; its action remains inactive.

No separate edit form was found in either Library page. Its frontend service and reusable editor are prepared, but the visible Edit action stays inactive until the user approves reuse of the creation layout with prefilled fields and changed labels. No additional edit, add-song, deletion confirmation, empty, error, or mobile screen is claimed. Motion reads returned `METHOD_NOT_FOUND`, and plugin 0.5.0/server 0.6.0 continue to mark context reads unverified.

Chrome verified detail navigation and seven source table rows in both themes; local filtering reduced the Midnight query to one row. A compiled authenticated browser test created a public playlist, refreshed Library metadata, and opened its detail without page errors. This uses a simulated API and is not evidence of real Zitadel or storage availability. All 73 unit tests and the compiled-server smoke checks passed. Scoped design baselines were saved under `.figwright/snapshots/` for future diffs.

## Home section preparation — 2026-10-09

Full context and screenshots were inspected per section, without depth-limited implementation reads. Existing components and all 115 tokens were checked through the component/token joins. Iconify remains the user-authorized standard icon source; locally imported Lucide Shuffle and filled MDI Play are used in the featured controls. Hidden cover decoration is absent from the visible source and is not reconstructed. Catalog imagery stays data-driven.

| Section                            | Desktop dark | Desktop light | Tablet dark                     | Prepared component                 |
| ---------------------------------- | ------------ | ------------- | ------------------------------- | ---------------------------------- |
| Introduction and weekly statistics | `11:423`     | `141:6749`    | `63:3292`                       | HomeHero                           |
| Listening history                  | `11:652`     | `141:6750`    | `63:3376`                       | RecentSongs                        |
| Featured playlist                  | `129:2630`   | `141:6751`    | `130:3228`                      | FeaturedPlaylist                   |
| Personalized mixes                 | `11:583`     | `141:6752`    | `63:3309`                       | CollectionShelf, mixes variant     |
| Personal playlists                 | `11:710`     | `141:6753`    | No distinct tablet variant read | CollectionShelf, playlists variant |

Hero preserves 242 px height, 32 px padding/gap, and the 320 px statistics column. RecentSongs follows the desktop source's unusual fixed heading text bounds (35.154 / 21.344 px); tablet uses 28 / 17 px. Its 272 × 55 px rows wrap with 12 px column / 24 px row gaps on desktop and 32 / 16 px on tablet. This avoids inventing a grid from child coordinates. Collection cards preserve 205 × 258 px bounds, 185 px covers, 10/12 px padding, and 8 px internal gaps. Mix columns change from 12 to 16 px in the inspected tablet variant. The playlist shelf keeps its shared layout rather than inventing another tablet variant.

FeaturedPlaylist uses two equal flexible columns, 32 px padding/gap, a 220 px desktop / 185 px tablet cover, 40 px circular actions, and 66 px track cards. The shuffle surface binds to `Color/Bg/Elevated`, including the distinct light value `#EBEBEB`, rather than substituting the light border color. Browser heights matched 474 px desktop and 460 px tablet with the source content. Figma reports the five track cards as separate instances with title/artist/duration properties; data is supplied through props and never hardcoded into production music content.

Chrome verified desktop 1290 px and tablet 880 px section widths in both themes, loaded DM Sans, inspected screenshots, native keyboard activation, and selection/play/shuffle callbacks. Local Iconify data rendered during SSR and client mounting, with no external icon requests or browser errors. Tablet/light combinations reused the inspected desktop light tokens; a separate tablet light section audit is not claimed. The fixtures were removed after verification and are not product routes. Verified reuse is recorded in [FigmaComponentMap.md](FigmaComponentMap.md); generated baselines under `.figwright/snapshots/` support future design diffs.

The Home service uses the actual `/users/{id}/listening-history`, `/users/{id}/listening-stats`, `/mixes`, and `/playlists/users/{userId}` contracts. tests preserve string subject IDs above JavaScript's safe integer range, isolate per-user tokens, disable shared caching, and retain upstream failures. Zero statistics come only from actual zero values, never from a swallowed failure. These are mock protocol tests; real API/Zitadel validation remains pending service availability.

The API snapshot does not designate a featured playlist or provide per-playlist play ranking and complete duration metadata. The component is prepared, but no selection/ranking is invented. The product root is still the original scaffold; controller, artwork, page mounting, and navigation integration remain pending. Missing loading, empty, error, mobile, paused, muted, and notification designs remain pending. Motion calls for all five desktop section roots returned `METHOD_NOT_FOUND`. The plugin still reports version 0.5.0 against server 0.6.0, so reads are flagged unverified.
