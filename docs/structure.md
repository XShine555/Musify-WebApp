# Structure

See the [architecture guide](architecture.md) for component locations, responsibility boundaries, data flow, state ownership, and rules for keeping the file structure small.

- `AGENTS.md`: English-only documentation policy and code conventions.
- `src/env.ts`: private SvelteKit 3 environment variables.
- `src/lib/server/`: configuration, OIDC, sessions, redirects, and API access.
- `src/lib/api/`: independent generated schema.
- `src/lib/types/`: shared types without server logic.
- `src/lib/components/`: presentation controls and verified layout/Home sections.
- `src/lib/player/`: native audio, cumulative listening progress, and the per-layout Svelte bridge.
- `src/lib/theme/tokens.css`: Figma variables with separate dark/light scopes applied by AppShell.
- `src/routes/(app)/`: authenticated persistent layout and partial Home composition.
- `src/routes/auth/`: authentication page and OIDC endpoints.
- `tests/`: sessions, redirects, and cookie and token isolation.

The `#lib/server/*`, `#lib/data/*`, and `#lib/types/*` imports resolve explicitly to TypeScript files. There are no workspaces, links, or imports into `../web-player`. Future components and tokens will be built from Musify - MusicWebApp in Figma.
