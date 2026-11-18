# SSR, performance, and interaction plan

Research date: 2026-11-07. Status: proposal, not implemented. This is a source audit and documentation review, not a production benchmark. Priorities below are hypotheses until measured.

## Current architecture and findings

- `vite.config.ts` configures SvelteKit 3 with adapter-node. Routes use server loads; no explicit `ssr = false` was found in `src`. Keep SSR for the initial document and client navigation thereafter. This is an improvement of existing SSR, not an SSR migration.
- `Src/routes/(app)/+layout.server.ts` awaits `loadPlaylistLibrary` and sends `private, no-store`. The library loader fetches owned playlists, then requests a count for each playlist in batches of five. This creates additional API work on a shared load path. Measure how often this load reruns rather than assuming every navigation reruns it.
- `Src/lib/server/library.ts` collects every page sequentially, up to a guard of 1,000 pages. Music, favorites, and playlist loaders use this pattern. Initial response size and latency therefore grow with library size.
- `Src/lib/player/library.ts` updates likes after the toggle response, not before. It already reconciles ambiguous failures through a read instead of replaying a toggle. Preserve this correctness behavior.
- `Src/lib/playlists/mutations.svelte.ts` already has pending and uncertain operation locks. Extend this ownership model rather than introducing an unrelated global mutation framework.
- `Src/app.html` already preloads link data on hover. `CoverImage` already uses lazy images by default and fixed-size cover containers. Fonts already use `font-display: swap`, but the variable font is TTF.
- `PlaybackSession` creates browser audio on mount. Preserve player lifetime across navigation and keep browser APIs out of SSR.
- Queue expansion currently animates flex-basis, which can repeatedly lay out the content and tables. Profile this before changing the approved behavior.

## 1. Establish a baseline (first delivery)

Measure a production build using adapter-node/preview with realistic authenticated data. Keep illustrative mode as a separate visual test, not evidence for API performance.

Cover cold document loads, warm client navigation, Back/Forward, searching, scrolling, queue expansion, liking, playlist edits, and audio start. Compare small libraries with 1,000 and 10,000 tracks, desktop/mobile widths, and throttled CPU/network.

Record TTFB, LCP, INP, CLS, route data bytes, JS transfer/parse time, API request counts, server load spans, click-to-feedback, click-to-confirmation, and click-to-audible-playback. Use p50/p75/p95 and distinguish lab runs from field measurements. Do not log credentials, signed stream URLs, or private catalog contents.

Initial budgets: field p75 LCP <= 2.5s, INP <= 200ms, CLS <= 0.1; immediate local feedback within 100ms as a product goal. Establish API and playback budgets from measured hosting/network conditions. A UI acknowledgment must not be counted as backend completion.

Acceptance: reproducible scenarios and a baseline report identifying the slowest spans and largest bundles. Do not optimize against the Vite development server.

## 2. Shorten the SSR critical path

1. Separate critical shell/session and first-screen data from secondary counts and distant sections. Evaluate server promise streaming for secondary data, with bounded errors and timeouts, while checking reverse-proxy buffering.
2. Reuse playlist summaries already fetched within a request. Avoid count requests on shell paths where counts are not displayed. Preserve counts where the verified design needs them; do not substitute unknown values with zero.
3. Load independent API resources concurrently with bounded concurrency. Avoid an awaited parent load unless its data is actually required.
4. Replace collect-all initial page loading with a bounded first page and progressive loading. Existing API filters/sorting must be verified first: client filtering over one page must never masquerade as a search over the whole library. Do not change complete playlist playback to play only the loaded page.
5. Keep private responses private. Start with request-scoped deduplication. Introduce browser-session caching only with user identity keys, invalidation on mutations, and clearing on logout/account switch. Shared caches for personalized HTML/data are not proposed.
6. Confirm authenticated HTML contains meaningful initial content without JavaScript, hydration has no mismatch, and tokens remain server-only. Client audio and local preferences remain mounted after hydration.

Acceptance: initial data work bounded by visible content, fewer redundant requests, no cross-user state leakage, and unchanged authorization.

## 3. Optimistic UI: immediate feedback with server reconciliation

Maintain confirmed data plus a small per-entity pending overlay in the existing client session/context. All views derive from the same effective state. Keep overlays out of server module singletons.

Operation lifecycle:

1. Validate locally and capture the entity's confirmed value, revision, and operation ID.
2. Apply a local prediction synchronously; expose a pending state without blocking unrelated entities.
3. Send one request through the existing BFF/API contract.
4. On definitive success, merge the authoritative response and refresh only affected resources when needed.
5. On definitive rejection, remove that operation's overlay and explain the failure inline while preserving the draft.
6. On timeout, abort, connection loss, or an otherwise ambiguous result, reconcile with a server read. The write may already have committed. Mark unresolved state uncertain and offer a read/recovery action; do not blindly retry.

Do not roll back a whole stale snapshot over newer edits. Reject stale responses by operation ID/revision, serialize writes for the same entity, and let unrelated entities proceed. If reads are eventually consistent, retain a bounded pending/uncertain overlay and reconcile again with backoff rather than immediately overwriting a confirmed prediction with an older read.

| Action                   | Immediate behavior                                               | Confirmation and recovery                                                                                                          |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Like/unlike              | Update heart in player, queue, lists, and count together         | Existing toggle is non-idempotent. One in-flight toggle per track; never automatically replay it. Re-read after ambiguous failure. |
| Add/remove playlist song | Update visible membership and count when locally known           | Preserve ownership checks and existing uncertain locks; restore only the affected row on rejection.                                |
| Edit playlist text       | Display the submitted draft with pending feedback                | Merge server-normalized values; preserve draft on failure.                                                                         |
| Delete playlist          | Retain existing confirmation, then pending feedback              | Keep conservative handling initially. Do not promise Undo without a restore contract.                                              |
| Upload/process audio     | Show local files/progress immediately                            | Distinguish uploading, accepted, processing, ready, and failed. Never mark playable before server readiness.                       |
| Play/seek                | Acknowledge intent and update local progress/queue appropriately | Actual playing state follows audio events; show buffering/failure if media is not ready.                                           |

Start with likes as a small vertical slice. A desired-state/idempotency endpoint could simplify future retries, but requires a separately approved backend contract change. Remote functions and overridable `$derived` support optimistic patterns; neither requires rewriting the existing REST/BFF architecture.

Acceptance: test delayed responses, rapid repeated clicks, failures before/after commit, out-of-order responses, navigation during a write, refresh races, and account switching. A single like remains consistent across every visible surface.

## 4. Lists, assets, and navigation

- After pagination, profile DOM size and filtering. Introduce virtualization only if necessary, preserving keyboard focus, row semantics, context menus, scroll restoration, and full-dataset search semantics.
- Inspect initial route bundles. Lazy-load heavy editors/dialogs on intent if they materially affect startup. Do not add dynamic imports to tiny controls merely to split files.
- Evaluate WOFF2 conversion/subsetting for the existing font with required glyph coverage. Preload only an actually critical font; measure LCP and layout shift before retaining the change.
- Request appropriately sized cover images only where the image service supports it; preserve aspect ratios and failed-image fallback. Use eager loading for visible critical art and lazy loading below the fold.
- Keep current hover preload and measure its API cost. Cancel stale search requests, debounce remote searches, preserve filters in URL/state, and keep previous results visible during refresh where appropriate.
- Preserve one page scroll region, independent queue scroll, stable scrollbar geometry, and audio continuity. No internal table scroll redesign is proposed.

## 5. Motion, accessibility, and perceived speed

Use a small shared motion policy: proposed 100-160ms for dismissals/menus and 200-280ms for emphasis. Treat these as starting values, not new Figma specifications. Reuse existing designs; missing skeleton/error-state designs require design work before implementation.

Prefer opacity/transform for effects that can avoid layout. Profile queue reflow; compare its current animation with a FLIP-style approach or immediate layout plus a visual transition. Do not promise zero-layout cost while the content genuinely changes width. Never animate scrollbar dimensions or offsets during scrolling.

Avoid animating entire pages on every navigation, prolonged exit animations that delay interaction, and `transition: all`. Honor reduced motion, preserve focus and Escape behavior, announce meaningful asynchronous results accessibly, and avoid disabled controls that silently hide why an action is unavailable.

For progress, distinguish a quick acknowledgment from a genuinely slow operation. Preserve previous content during refresh, show real progress where available, and reserve skeleton geometry to prevent shifts. Replace blocking browser alerts with designed inline feedback when the matching states are available.

## 6. Delivery order and verification

| Order | Delivery                                                    | Exit condition                                                               |
| ----- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| P0    | Production baseline and SSR/API traces                      | Repeatable report; bottlenecks measured                                      |
| P1    | Optimistic likes with shared state and reconciliation       | Latency/failure/race tests pass; all surfaces agree                          |
| P1    | Shared loader request reduction and bounded first-page data | Request counts/payloads reduced; complete search/playback semantics retained |
| P2    | Playlist optimism and targeted invalidation                 | Pending/uncertain/delete behavior remains correct                            |
| P2    | Bundle/font/image changes justified by baseline             | Better metrics without visual or hydration regressions                       |
| P2    | Queue/motion and loading feedback refinements               | Smooth on throttled CPU; reduced motion and keyboard pass                    |
| P3    | Virtualization or cross-session cache if still justified    | Demonstrated benefit on large datasets; isolation verified                   |

Implement as small reviewable changes. For behavioral work run check, lint on touched scope, relevant tests, and build. Run smoke checks for SSR/session/API/server behavior. Repeat the same production scenarios after each meaningful change; preserve desktop/mobile and dark/light appearance, scroll boundaries, icon dimensions, fallback covers, and player continuity. Documentation-only planning requires formatting/content review, not a fresh application test run.

## Sources

- [SvelteKit performance](https://svelte.dev/docs/kit/performance): production measurement, loading and asset guidance.
- [Page options](https://svelte.dev/docs/kit/page-options) and [load](https://svelte.dev/docs/kit/load): rendering defaults, concurrency, dependencies, streaming, and invalidation.
- [State management](https://svelte.dev/docs/kit/state-management): avoid shared server state and preserve client state deliberately.
- [Svelte derived state](https://svelte.dev/docs/svelte/$derived) and [remote functions](https://svelte.dev/docs/kit/remote-functions): optimistic state patterns; optional tools rather than a required migration.
- [SvelteKit observability](https://svelte.dev/docs/kit/observability): server tracing options, subject to installed-version verification.
- [Web Vitals](https://web.dev/articles/vitals) and [INP optimization](https://web.dev/articles/optimize-inp): responsiveness and field targets.
- [Animation performance](https://web.dev/articles/animations-guide) and [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion): rendering costs and accessibility.
