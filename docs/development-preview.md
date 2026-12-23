# Development preview

`npm run preview:layout` starts the real SvelteKit application at `http://127.0.0.1:5184` with `DEMO=true`. It uses the same routes, layout, components and playback as the product, so there is no separate preview page.

Callbacks must be registered on the existing Zitadel application: `http://127.0.0.1:5184/auth/callback` and `http://127.0.0.1:5184/`. Stop the server with Ctrl+C.

## Demo mode

```sh
npm run dev -- --demo   # or: npm run dev:demo
```

Starts the normal dev server (port 5174) with sample data and no backend. Plain `npm run dev` never uses it. `scripts/dev.mjs` handles the flag: it sets `DEMO=true` for that process only and forwards other arguments to Vite (for example `--port 5199`).

The demo replaces the API, not the pages:

- `hooks.server.ts` signs in a sample administrator, and its `handleFetch` hands every API request to `server/demo-api.ts`. Loaders, endpoints and components run the code of the product and do not know they are in a demo.
- `server/demo-catalog.ts` holds the sample content of the Figma screens, typed with the API contract. `tests/demo-api.test.ts` runs the real loaders against it.
- Favorites, follows and read notifications last until the server restarts. Any other change answers 403, so forms and dialogs show their failure state.
- Covers are empty pictures, so the pages draw their own placeholder.
- What the API does not offer is not in the demo either, such as global playlist results in the search.
- The player is `PreviewPlaybackController`: choosing a song shows it with its queue and sample devices, but nothing sounds.

`?demoSession=signed-out` previews any page without a session and `?demoSession=signed-in` switches back; a `musify-demo-session` cookie keeps the choice. Pages that need an account redirect to the sign-in page, as in the product. `?homeState=empty` shows Home without content, also with a real session in development.

Demo mode applies only when the Vite dev server is running (`dev`) and the flag is set (`isDemoMode()` in `src/lib/server/config.ts`). Production builds ignore it and never fall back to sample data.

## Theme

`?theme=light` or `?theme=dark` on any page changes the theme and a `musify_theme` cookie keeps it. It works in production too; no screen offers the choice yet.
