# Development preview

How to review layouts and uploads locally without the real services.

## Upload songs

The new-song workflow is available at `/upload` (development: `http://127.0.0.1:5184/upload`). Select multiple MP3, M4A, AAC, WAV, FLAC, OGG, OPUS, WMA or AIFF files, edit their local title/cover/genres/explicit flag, and upload the ready batch. Editing here prepares new files; editing existing songs remains deferred until the backend supports it. Back to Music stays inactive until its destination is implemented.

With an authenticated session, genres and reservations come from the existing API, files transfer directly to storage, and creation is confirmed afterward. Uploaded indicates creation, not completed processing. Quotas remain server-controlled. Failures stop the batch without automatic confirmation retries. Without a session, explicit development fixture mode permits layout/file review and disables real uploads.

Unit tests, compiled-server authorization/origin checks and Chrome uploads against simulated API/storage services pass. Real Zitadel/API/storage validation remains pending: the configured local API and identity-provider ports were not listening during verification. Confirm storage CORS and signed headers with the actual deployment before treating this as verified end-to-end integration. Library follows Upload; its dark/light gallery and create-playlist modal have now been inspected in Figma.

## Development Home

Music is available at `/music`, including owned uploads, local search, processing filters and playback of completed songs. Upload navigation preserves the theme. CreatedSongs is available directly at `/user/[id]/songs`, with the actual creator's completed owned songs and the existing song cards; profile navigation remains pending. In development fixture mode both views retain inspected Figma examples with audio and mutations disabled. See [PendingWork.md](pending-work.md) for editing, deletion and missing design variants.

Run `npm run preview:layout` and continue working at `http://127.0.0.1:5184/#home`. This now starts the **SvelteKit application itself**, using the same Home route, persistent layout, components, and playback integration as the product. There is no separate standalone preview page to complete. `?theme=light` selects the light theme. Home and queue retain independent scrolling with hidden scrollbars.

The launcher enables `HOME_LAYOUT_PREVIEW=true` in development. Without a session, server-side fixture data preserves the complete user-approved layout, including the featured playlist, statistics, current track, and queue. Sample selection, previous/next, seek display, volume, mute, and queue visibility can be reviewed locally. Sample audio playback and unavailable operations remain disabled; sample IDs never request stream tickets or listening reports.

With a valid session, the same page loads real Home data and connects recent songs, mixes, and personal playlist cards to the existing streaming API. Both current-track hearts share the real favorite state. Playlist playback loads all pages; favorite mutations use the API-returned state and do not automatically retry an ambiguous toggle. The illustrative featured section remains visible in this development workflow until its API contract exists, with its playback actions disabled. Other incomplete destinations/actions remain visible but inactive. Authentication callbacks must match this development origin and be registered on the existing Zitadel application; for this launcher use `http://127.0.0.1:5184/auth/callback` and `http://127.0.0.1:5184/` as the corresponding configured destinations.

The flag is ignored in production. Compiled/container builds continue to require an authenticated session and never use fixture data as a fallback for failed API requests. Fixtures are isolated in `src/lib/server/home-layout-fixture.ts`; all UI changes go into the actual route/components. Real API, AAC gateway, and Zitadel validation still requires their configuration and availability. Stop the development server with Ctrl+C.
