# Development preview

`npm run preview:layout` starts the real SvelteKit application at `http://127.0.0.1:5184` with `DEMO=true`. It uses the same routes, layout, components and playback as the product, so there is no separate preview page. `?theme=light` selects the light theme.

- Without a session, server-side fixtures keep the complete designed layout visible (Home, Music, CreatedSongs, Library, Search, discovery). Sample audio never plays, sample ids never request stream tickets or listening reports, and operations that need the API stay disabled.
- With a valid session, the same pages load real API data. The illustrative featured section stays visible until its contract exists, with its actions disabled.
- The flag is ignored in production. Compiled and container builds always require a session and never fall back to fixtures when a request fails.
- The administration area (`/admin`, `/admin/songs`, `/admin/playlists`, `/admin/albums`, `/admin/users`, `/admin/activity-log`) reads `createAdminLayoutFixture()` in this preview. Outside the preview it reads the real `/admin/*` API and is only available to sessions whose access token carries the Zitadel `administrator` project role; everyone else gets 404. Edit dialogs open and accept input but never save, and deletion stays inactive.
- Fixtures live in `src/lib/server/*-fixture.ts`. Make UI changes in the real route and components, not in the fixtures.
- Callbacks must be registered on the existing Zitadel application: `http://127.0.0.1:5184/auth/callback` and `http://127.0.0.1:5184/`.
- `/upload` in preview lets you review local files but cannot reserve storage or create tracks.

Stop the server with Ctrl+C.

## Demo mode

```sh
npm run dev -- --demo   # or: npm run dev:demo
```

Starts the normal dev server (port 5174) with illustrative data and no session. Plain `npm run dev` never uses demo data. `scripts/dev.mjs` handles the flag: it sets `DEMO=true` for that process only and forwards other arguments to Vite (for example `--port 5199`).

To preview the same fixtures signed out, open any page with `?demoSession=signed-out`; `?demoSession=signed-in` switches back. The choice is kept in a `musify-demo-session` cookie, so it survives navigation and reloads (`isSignedOutDemo()` in `src/lib/server/demo-session.ts`). Signed out, the layout drops the sample user: the header and player show their anonymous state, Home shows its no-login layout (the same as `?homeState=no-login`), and the other pages keep their fixtures. It is a runtime switch rather than a launcher flag because two dev servers started from this folder share the generated environment in `.svelte-kit`. The parameter and cookie are ignored outside demo mode.

Demo data applies only when all of these hold (`isDemoMode()` in `src/lib/server/config.ts`, plus `!locals.user` in each route): the Vite dev server is running (`dev`), the flag is set, and there is no valid session. Production builds ignore it.
