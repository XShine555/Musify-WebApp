# WebApp

Musify web client: SvelteKit 3, Svelte 5 (runes), strict TypeScript.

## Scope

- Use only capabilities the existing API supports. Do not extend backend contracts or simulate missing operations. Leave unsupported fields blank, keep unsupported actions inactive, and document the gap.
- Keep new-song upload and existing-track editing separate. The upload editor prepares local metadata before `POST /tracks` and is never reused to update a track. Existing tracks use the owner-authorized update flow and send only fields the API supports.
- The app is independent of `web-player/`. Read it to understand the API and Zitadel protocols, but never import its components, styles, config, or modules.
- This app replaces `web-player` and reuses its OIDC configuration and API contracts. Change registered redirect destinations only when the origin changes.
- Check the manifest and installed types before using an API from another SvelteKit or Svelte version.
- Placement, dependencies, and state ownership are detailed in [docs/architecture.md](docs/architecture.md). This file is the short enforceable summary.

## Architecture

- Separate presentation, use-case coordination, service access, and data transformation. Do not put everything in one route or component.
- A component receives data and emits interactions. A route validates context and coordinates one operation. A service knows an external protocol. A pure function transforms data.
- Components never depend on authentication internals, credentials, or server clients. No circular imports.
- Create files and folders only for a real responsibility or reuse. No empty scaffolds, forwarding-only layers, duplicated DTO types, or barrel exports. Keep small single-use code, local prop types, constants, and scoped styles in the component.
- Component folders are flat and named by responsibility: `ui`, `layout`, `music` (existing-track management only), `upload`, `albums`, `playlists`, `search`, `catalog`, `collections`, `home`, `player`.

Where things go:

- `src/routes/`: compose pages, adapt requests and responses. Handlers, actions, and `load` coordinate services; extract reusable logic.
- `src/lib/layout/`: shared layout and navigation state.
- `src/lib/server/`: authentication, sessions, private config, API integration, server-only code.
- `src/lib/types/`: shared types with no side effects or secrets.
- `src/lib/api/schema.d.ts`: generated API contract. Regenerate with the script; never edit.
- `src/lib/components/`: presentation components with clear props, events, and states.
- `src/lib/data/`: pure domain transformations.
- `src/lib/utils/`: generic helpers without domain knowledge. Not a catch-all.
- `src/lib/player/`, `src/lib/theme/`: playback and theme logic.
- `scripts/`, `tests/`: tools and behavior tests.

## Code rules

Apply to new and touched code only. Generated files (OpenAPI types, SvelteKit route types) are never edited by hand. Prettier and ESLint enforce what they can.

### General

- Write all technical text in English: code, comments, docs, logs, errors, commit messages. Use `-`, never the em dash.
- One responsibility per function, module, and component. No empty scaffolding.
- Descriptive names. Booleans read as conditions. Add units to names. Name meaningful limits.
- Return early on invalid input. Do not mutate arguments unless that is the function's job.
- Handle errors at the right layer and keep the detail. Never catch only to ignore, and never return empty data for a failure.
- Comment only a decision, constraint, or workaround the code cannot show.
- Never commit secrets, keys, tokens, or `.env` files. Never log credentials.

### Paths

- Follow the standard SvelteKit and JavaScript conventions. Folders and files are lowercase `kebab-case`, with no spaces. The source root is `src/`.
- Svelte components are PascalCase.
- Route folders are kebab-case URL segments. Route special files keep the framework names.
- Tests are kebab-case with `.test.ts`.
- Names a tool requires keep their form (`README.md`, `AGENTS.md`, `Dockerfile`, `package.json`, `tsconfig.json`, `vite.config.ts`, lock files, leading-dot names, `node_modules`).
- Rename with `git mv`. On Windows a case-only rename takes two steps.

### TypeScript

- `camelCase`: variables, functions, properties, parameters.
- `PascalCase`: types, enums, components.
- `UPPER_SNAKE_CASE`: global constants and fixed limits.
- No `_` prefix for private members, no `I` prefix for interfaces.
- Functions start with a verb. Never name a state-changing function `get...`.
- `const` by default, `let` only to reassign. Braces on every `if`, `else`, and loop. `===` only. No nested ternaries.
- No `any`, double assertions, or `!`. An assertion does not validate an HTTP response, cookie, form, or env variable: check it.
- No floating promises. A cancelable request takes an `AbortSignal` and passes it on. Use `Promise.all` for independent work.
- Required data is not optional. One type per operation, not one type with many optional fields.
- A closed set (state, mode, kind) is a union of literals, converted from wire values at one boundary, with an exhaustive `switch`.
- Named types, not tuples. An options object, not optional parameters.
- `import type` for type-only imports. Use generated OpenAPI and SvelteKit types before writing new ones.

### Blocks and formatting

- Prettier fixes whitespace, not grouping. You group the code.
- One statement per line.
- One blank line between steps: read input, validate, transform, call, return. Keep one step together; no blank line between every statement.
- Blank line after a closing `}` when code follows, and after a guard clause.
- Blank line between import groups (external first, then project), types, constants, and functions.
- Do not disable an ESLint rule inline; fix the code or change `eslint.config.js`.
- Reread each touched function as a whole, and run `npm run format` before finishing.

### Logging

- `Debug` for development detail, `Information` for significant events, `Warning` for recoverable problems, `Error` for failures the user sees.
- Use named placeholders and name the entity and its id. Never log tokens or secrets.

### Svelte and SvelteKit

- Svelte 5 only: `$props()`, `$state`, `$derived`, `$effect`. No `export let`, `$:`, or legacy events.
- `$derived` for computed values. `$effect` only for real synchronization, with cleanup. Stable keys in `{#each}`. No complex logic in markup.
- In `<script>`, separate imports, types, props, state, derived values, effects, and handlers with blank lines. Separate `<script>`, markup, and `<style>` the same way.
- Components never handle credentials or import `server/` modules. Get data from `load`, actions, or endpoints, and pass it as props.
- Isolate each user's state in SSR: no sessions, tokens, or personal data in shared mutable singletons. Keep tokens out of serialized data and JavaScript-readable storage.
- Validate and authorize on the server. Hiding a button is not a permission check.
- Handle loading, empty, error, and submitting states. Use semantic HTML, labels, visible focus, and keyboard access.

## Import paths

- Use configured prefixes, never relative imports, including type-only and dynamic imports.
- Application modules use `#lib`. Framework modules use their prefixes (`$app/...`).
- Generated route types follow the same rule. Never import from `./$types`: use a configured prefix that resolves to that route's types, and if none exists, configure and verify one first.
- Do not assume `$app/types` or `#lib` exports route types, replace them with generic types, duplicate them, or edit generated files.
- Define aliases in the supported config (TypeScript, Vite, tests) and keep them consistent. Never invent a prefix.

## Naming exceptions and design tokens

- The sidebar component is `SideBar` (capital B) in `src/lib/components/layout/SideBar.svelte`. This is an explicit user preference. Do not revert it to `Sidebar` or report it as a typo.
- CSS tokens keep `sidebar` and `placeholder` as full lowercase words.
- Figma-derived token names match the Figma variable: keep all words and their order, turn `/` and camel-case boundaries into hyphens, use the `--musify-` prefix. Never shorten words. Update all aliases when renaming.
- Shared sizing contracts in `theme/component-tokens.css` may use descriptive role names. Keep one-off variables in their owner. Promote one to shared scope only when callers use it.

## Design fidelity

- Build only pages, layouts, components, and states verified in Figma. Do not invent designs or add screens from proposed route names.
- If a design is missing, report it and leave that work pending. Continue work that has designs. Do not improvise mobile layouts or missing states.
- Icons: use Iconify with explicit local imports, so SSR does not fetch the Iconify API. Match the Figma purpose, size, stroke, color, and state, and record differences. Keep brand artwork as original assets. Use a Figma-exported icon only when Iconify cannot represent it, and document it.
- Home: keep developing the existing complete Home on port 5184. The dev launcher serves the real SvelteKit route and keeps illustrative sections where integration is incomplete.
  - Use real data and playback when a valid session exists.
  - Keep pending actions visible but inactive. Never send illustrative ids to the API or fake playable audio.
  - Fixture mode is development-only. Production auth and API checks stay intact.
  - Do not invent a featured designation or listening statistics.
- Approved exceptions:
  - Login/register without a design: basic native HTML, no custom styles, delegating to the Zitadel flow.
  - Playlist editing: reuse the creation form with prefilled metadata, the existing cover, and "Edit playlist" / "Save changes" labels. Illustrative mode may open it but never saves.
  - Scrollbars: thin, theme-aware (dark in dark theme, light in light theme) in scrollable regions. Home and `NowPlayingQueue` hide scrollbars but keep native scrolling. Style them in the shared theme layer. This does not allow restyling the login page.
- Derive structure and tokens from the actual Figma context. Keep reusable styles in shared sources.

## Tests

- Test meaningful behavior and risk: errors, permissions, user isolation, validation, regressions. Do not test what only mirrors the implementation.
- Use Vitest (`npm test`). Write test descriptions in English.

## Verification

- Before finishing, run `npm run lint`, `npm run check`, `npm test` and `npm run build` (and `npm ci` first when `CI=true`).
- Run `npm run test:smoke` when changing sessions, permissions, API integration, startup, or compiled server behavior.
- `npm run lint` runs Prettier and ESLint over `src/`, `tests/`, and config files. Do not add new warnings, and report the warning count of touched files.
- Documentation-only changes need a content and format review, not a rebuild.
- Do not commit build artifacts.
- Say what changed, how it was verified, and which real integrations are still pending. Never call an integration validated if it was only tested with mocks.

## Version control

- No AI `Co-Authored-By` trailer or other AI attribution in commits or pull requests.
- Commit messages in English, one logical change per commit.
- Never bypass hooks or verification (`--no-verify`).
- Touch only files that belong to the task. Leave unrelated modified files unstaged.
