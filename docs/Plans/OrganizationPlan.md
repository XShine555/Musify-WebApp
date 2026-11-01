# WebApp source naming and organization

## Top-level layout

Keep tool-discovered entry points and configuration files at the repository root.
Their responsibilities are grouped here so developers can find them without
moving them into tool-incompatible directories:

- Project commands and dependency manifests: `package.json` and
  `package-lock.json`.
- TypeScript, SvelteKit, Vite, Vitest, npm, and formatting configuration:
  `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `.npmrc`,
  `.prettierrc`, and `.prettierignore`.
- Standalone WebApp container setup: `Dockerfile`, `compose.yaml`,
  `.dockerignore`, and `.env.example`. The complete multi-service deployment
  remains owned by the separate Deploy repository.
- Repository filters and contributor guidance: `.gitignore`, `AGENTS.md`,
  `CHAT.md`, and `README.md`.
- Project-owned directories: `Docs/` (including the local ignored `Plans/` archive),
  `Scripts/`, `Src/`, `Static/`, and `Tests/`.

Generated or installed directories such as `.svelte-kit/` and `node_modules/`
are runtime artifacts and should remain excluded from version control.

## Naming boundary

The source root is PascalCase as `Src/` and is configured through SvelteKit's
`files.src` option. Other project-owned directories outside it use PascalCase too,
such as `Docs/`, `Scripts/`, and `Tests/`. Inside `Src/`, follow Svelte and
SvelteKit conventions:

- Inside `Src/`, keep SvelteKit framework directories such as `lib/` and `routes/` lowercase.
- Use lowercase kebab-case for route directories, library directories, TypeScript
  modules, stylesheets, and asset filenames.
- Use lowerCamelCase for dynamic route parameters, such as `[id]`, `[albumId]`,
  and `[trackId]`.
- Use PascalCase for Svelte component filenames, such as `SideBar.svelte` and
  `PlaylistEditor.svelte`.
- Preserve SvelteKit's exact reserved filenames: `+page.svelte`,
  `+page.server.ts`, `+layout.svelte`, `+layout.server.ts`, `+server.ts`, and
  the hook filenames `hooks.ts` and `hooks.server.ts`.
- Keep standard filenames such as `app.html`, `app.d.ts`, and `schema.d.ts` in
  their conventional lowercase form. File extensions remain lowercase.
- Name project-owned directories outside `Src/` in PascalCase. SvelteKit assets
  use `Static/` through the configured `files.assets` option; protocol-required
  names such as `robots.txt` retain their standard spelling.
- Preserve tool-required names outside `Src/`, including `package.json`,
  `Dockerfile`, `compose.yaml`, `tsconfig.json`, `vite.config.ts`,
  `vitest.config.ts`, lockfiles, `README.md`, and dotfiles.

## Applied source structure

```text
WebApp/
├─ Docs/
│  ├─ Architecture.md
│  ├─ PendingWork.md
│  ├─ README.md
│  └─ Plans/                    # Local ignored planning archive
├─ Scripts/
├─ Tests/
├─ Src/
│  ├─ app.d.ts
│  ├─ app.html
│  ├─ env.ts
│  ├─ hooks.ts
│  ├─ hooks.server.ts
│  ├─ lib/
│  │  ├─ albums/
│  │  ├─ api/schema.d.ts
│  │  ├─ assets/{brand,fonts,icons}/
│  │  ├─ components/{home,layout,music,player,ui}/
│  │  ├─ data/
│  │  ├─ player/
│  │  ├─ playlists/
│  │  ├─ server/
│  │  ├─ theme/
│  │  ├─ types/
│  │  ├─ upload/
│  │  └─ index.ts
│  └─ routes/
│     ├─ (app)/
│     │  ├─ albums/create/
│     │  ├─ playlists/[id]/
│     │  ├─ user/[id]/songs/
│     │  └─ +page.svelte and feature routes
│     ├─ api/                         # Same-origin BFF endpoints
│     ├─ auth/                        # Login and OIDC callback endpoints
│     ├─ health/
│     ├─ +layout.svelte
│     └─ +layout.server.ts
└─ Static/
```

The route-group folder `(app)` does not add a public URL segment. Route
directories otherwise define the lowercase public URL paths. Components stay
flat within their responsibility folders; do not create one folder per
component or empty feature scaffolds.

## Route compatibility

`Src/hooks.ts` resolves known case variants to the lowercase route tree without
redirecting. It preserves the browser URL, query string, method, and request
body, so older PascalCase links and registered OIDC callback URLs remain
accepted. New links and integrations should use lowercase canonical paths.
When adding a route, add its lowercase pattern to the resolver if compatibility
with case variants is required. Keep upload-picture patterns ahead of dynamic
identifier patterns where their segment counts overlap.

## Import and generated-file references

- `#lib` imports point to lowercase library directories; component basenames
  remain PascalCase, for example
  `#lib/components/music/PlaylistEditor.svelte`.
- `#route-types` imports include the complete lowercase route path (and
  `(app)` route group where applicable). The installed SvelteKit version still
  supports the `files.src` option, although it is deprecated. Generated
  declarations live under `.svelte-kit/types/src/routes/` and must not be edited.
- `Scripts/GenerateApi.mjs` writes the generated OpenAPI contract to
  `Src/lib/api/schema.d.ts`. Regenerate it rather than editing it manually.
- `Docs/`, `Scripts/`, and `Tests/` remain PascalCase outside `Src/`; package
  commands and test discovery must use those exact paths.

## Validation notes

Route and module renames can be hidden by case-insensitive filesystems. Validate
the generated SvelteKit route types and imports on a case-sensitive environment
before treating the migration as portable. Preserve the ownership boundaries in
`../Architecture.md`; this naming update does not change feature behavior or
component responsibilities.
