# Development preview

`npm run preview:layout` starts the real SvelteKit application at `http://127.0.0.1:5184` with `HOME_LAYOUT_PREVIEW=true`. It uses the same routes, layout, components and playback as the product, so there is no separate preview page. `?theme=light` selects the light theme.

- Without a session, server-side fixtures keep the complete designed layout visible (Home, Music, CreatedSongs, Library, Search, discovery). Sample audio never plays, sample ids never request stream tickets or listening reports, and operations that need the API stay disabled.
- With a valid session, the same pages load real API data. The illustrative featured section stays visible until its contract exists, with its actions disabled.
- The flag is ignored in production. Compiled and container builds always require a session and never fall back to fixtures when a request fails.
- Fixtures live in `src/lib/server/*-fixture.ts`. Make UI changes in the real route and components, not in the fixtures.
- Callbacks must be registered on the existing Zitadel application: `http://127.0.0.1:5184/auth/callback` and `http://127.0.0.1:5184/`.
- `/upload` in preview lets you review local files but cannot reserve storage or create tracks.

Stop the server with Ctrl+C.
