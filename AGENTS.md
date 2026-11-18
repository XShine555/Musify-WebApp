# Code conventions for web-app

These instructions apply to the entire WebApp repository. Write code that is easy to read, verify, and maintain, with separate responsibilities, descriptive names, and visual blocks that make the flow clear.

## Scope and architecture

- Implement only capabilities already supported by the existing API. Do not extend backend contracts or simulate missing operations as part of frontend work. Leave unsupported fields blank, keep unsupported actions inactive, and document the gap. In particular, a track creation date is not its favorite-added date, and an unknown album is not a confirmed absence of an album.

- Keep new-song upload and existing-track editing as separate workflows. The upload editor prepares local metadata before `POST /tracks`; it must never be reused as an existing-track update operation. Existing songs use the owner-authorized track update flow and only submit fields supported by the API and inspected design.

- Follow [the architecture guide](Docs/Architecture.md) for component placement, dependency boundaries, state ownership, and file extraction. It is the detailed source of truth; keep this file as the concise enforceable summary.
- Prefer flat component directories by responsibility: `ui`, `layout`, `music` (existing-track management only), `upload`, `albums`, `playlists`, `search`, `catalog`, `collections`, `home`, and `player`. Keep local prop types, small helpers, constants, and scoped styles in their component. Do not create a directory or several companion files for every component.
- Create files and directories only for actual responsibilities or reuse. Avoid empty feature scaffolds, forwarding-only layers, duplicated DTO/model types, and barrel exports that obscure dependencies. Keep small single-use code local.

- This application is independent of `web-player/`. Consult that client to understand the API and Zitadel protocols, but do not import its components, styles, configuration, or modules, or add dependencies on its files.
- Use SvelteKit 3, Svelte 5 with runes, strict TypeScript, and the configured tools. Check the manifest and installed types before assuming an API from another version is still valid.
- Separate presentation, use-case coordination, service access, and data transformations. Do not concentrate all functionality in a route or component.
- Give each file a recognizable responsibility. Extract functions or modules when responsibilities differ, actual duplication exists, or complexity makes the code difficult to read. Avoid layers, classes, or files that only add indirection.
- Keep dependencies flowing in a clear direction. Components must not depend on authentication internals, credentials, or server clients. Avoid circular imports.

## Responsibility map

| Location                            | Responsibility                                                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Src/routes/`                       | Compose pages and adapt requests and responses. Handlers, actions, and `load` functions coordinate services; extract reusable logic. |
| `Src/lib/layout/`                   | Shared layout coordination and navigation state that is independent of individual page rendering.                                    |
| `Src/lib/server/`                   | Authentication, sessions, private configuration, API integration, and server-only operations.                                        |
| `Src/lib/types/`                    | Shared types without initialization, side effects, or access to secrets.                                                             |
| `Src/lib/api/schema.d.ts`           | Generated API contract. Regenerate it with the script; do not edit it manually.                                                      |
| `Src/lib/components/`               | Presentation components with well-defined props, events, and states. Create this directory when implementing the interface.          |
| `Src/lib/data/`                     | Domain transformations and helpers without side effects. Create when needed.                                                         |
| `Src/lib/utils/`                    | Generic utilities without domain knowledge. Do not use it as a catch-all for functions that are difficult to classify.               |
| `Src/lib/player/`, `Src/lib/theme/` | Playback and theme logic when implemented.                                                                                           |
| `Scripts/`, `Tests/`                | Development tools and behavioral verification.                                                                                       |

A component receives data and communicates interactions. A route validates context and coordinates an operation. A service understands an external protocol. A pure transformation converts data. Separate these responsibilities when a function performs all of them.

<!-- BEGIN shared:general (generated from Standards/Agents/General.md; edit it there) -->
## General rules

Base rules for every repository and every language. Language, framework, and infrastructure rules add to them. If two rules conflict, the more specific one wins, then the project's own `AGENTS.md`.

Apply the rules to new and touched code. Do not rewrite untouched files unless the task asks for it. Never edit generated files by hand.

### Language and text

- Write all technical text in English: code, comments, docs, logs, errors, scripts, commit messages.
- User-facing copy follows the product's localization. The language of the chat does not change the language of the repository.
- Keep official framework, tool, and API names unchanged.
- Use `-`, never the em dash.

### Code quality

- One responsibility per function, file, and component. Split validation, data access, transformation, state changes, and presentation.
- Create files, folders, and abstractions only for a real responsibility or real reuse. No empty scaffolding, no layer that only forwards calls.
- Use descriptive names. Booleans read as conditions. Add units when unclear.

  | Avoid | Use |
  | --- | --- |
  | `tmp`, `obj`, `res`, `cfg` | `pendingUpload`, `userProfile`, `response`, `retryOptions` |
  | `loading`, `notEnabled` | `isLoading`, `isDisabled` |
  | `timeout`, `size` | `timeoutMilliseconds`, `sizeBytes` |

- Name meaningful limits and durations (`maxRetries = 3`). Do not extract trivial literals.
- Return early on invalid input:

  ```ts
  // Wrong
  if (user) {
      if (user.isActive) {
          save(user);
      }
  }

  // Right
  if (!user || !user.isActive) {
      return;
  }

  save(user);
  ```

- Do not mutate arguments or shared data unless that is the function's job.
- Handle errors at the right layer and keep the diagnostic detail. Never swallow them:

  ```ts
  // Wrong
  try { return load(id); } catch { return []; }

  // Right: recover only when you can, otherwise let it reach the layer that can.
  ```

- Keep one style per repository. A different pattern needs a documented reason.
- Never commit secrets, keys, tokens, `.env` files, or real connection strings. Use placeholders. Never log credentials.

### Data modeling

- Required data is non-nullable. Use `null` only for real absence (no current item, lookup found nothing).
- Do not replace `null` with `""`, an empty id, a fake object, or a null-forgiving assertion (`!`).
- One payload per operation. Do not build one type with many optional fields:

  ```ts
  // Wrong
  type Command = { kind: string; trackId?: string; position?: number; volume?: number };

  // Right
  type Command =
      | { kind: 'Play'; trackId: string }
      | { kind: 'Seek'; position: number }
      | { kind: 'SetVolume'; volume: number };
  ```

- A closed set (state, mode, kind, source) is an enum or a union of literals, never a free string. Convert wire values at one boundary and validate external input.
- A partial update marks "unchanged" and "cleared" explicitly. Do not make every field nullable.
- Use a named type or record instead of a tuple. Do not use optional parameters to hide cases.

### Comments

- Comment only a decision, constraint, or workaround that the code and its names cannot show.
- Never narrate the next line. A comment does not replace a good name or a blank line.

### Logging

| Level | Use | Example |
| --- | --- | --- |
| Debug | Development detail | request flow, state change |
| Information | Expected, significant event | sign-in, upload completed |
| Warning | Recoverable problem | retry, fallback, stale response |
| Error | Failure the user sees or data loss, with the exception | save failed |

- Use templates with named placeholders, not string interpolation: `"Playlist {PlaylistId} not found"`.
- Never log tokens, passwords, or other secrets.

### Blocks and formatting

A formatter fixes whitespace. It does not decide which statements belong together. You do, in every change.

- One statement per line.
- One blank line between steps: read input, validate, load, check, change, save, return.
- Keep the statements of one step together. No blank line between every statement.
- Blank line after a closing `}` when more code follows. `else`, `catch`, `finally` stay attached.
- Blank line after a guard clause and before the final `return` (unless the function has one step).
- No double blank lines, none after `{` or before `}`.
- Long argument lists, conditions, and chains go one item per line.
- Before finishing, reread each touched function as a whole.

```ts
// Wrong
const user = await loadUser(id);
if (!user) return;
user.name = name; await save(user);
return user;

// Right
const user = await loadUser(id);

if (!user) {
    return;
}

user.name = name;
await save(user);

return user;
```

### Paths

Every folder and file name is PascalCase, with a lowercase extension. The only exception is everything inside `Src/`, `static/`, and `public/` of a web project, which follows the framework's convention.

```text
Docs/ConnectedDevelopment.md
Compose/Overlays/Production.yml
Scripts/Verify.sh
Api.Tests/PlaylistServiceTests.cs
Src/routes/user-settings/+page.svelte        (web project, inside Src/)
Src/lib/components/PlayerBar.svelte
Src/lib/stores/audio-player.svelte.ts
```

| Wrong | Right |
| --- | --- |
| `docs/connected-development.md` | `Docs/ConnectedDevelopment.md` |
| `compose_overlays/prod.yml` | `Compose/Overlays/Production.yml` |
| `my script.sh` | `MyScript.sh` |
| `Verify.SH` | `Verify.sh` |

Rules:

- No hyphens, underscores, or spaces. A dot separates PascalCase parts: `Api.Tests`, `Api.ConnectedDevelopment.Dockerfile`.
- A numeric prefix is allowed where order matters: `00-Common.conf`, `01-Default.conf` (two digits, hyphen, PascalCase).
- Tool-mandated names stay as the tool requires:
  - Leading-dot names and everything inside a leading-dot folder (`.gitea`, `.vscode`, `.env`, `.gitignore`).
  - `README.md`, `AGENTS.md`, `LICENSE`, `Dockerfile`, `compose.yml`, `package.json`, `tsconfig.json`, `appsettings.json`, `launchSettings.json`, `global.json`, `nuget.config`, `Directory.*.props`, lock files, and `<tool>.config.<ext>` (`vite.config.ts`).
  - Folders `node_modules`, `static`, `public`, `bin`, `obj`.
  - Compound extensions that tools pair by name: `Page.axaml.cs`, `Name.test.ts`, `Name.d.ts`.
- Generated files (EF Core migrations, generated API clients) keep the generator's names.
- Other justified exceptions go in `naming.allow` of the repository in `Standards/Repos.json`, with a reason.

Web projects (`naming.webSource` set in `Repos.json`), inside `Src/`, `static/`, and `public/`:

| What | Convention | Example |
| --- | --- | --- |
| Route folders | lowercase kebab-case (URL segments) | `Src/routes/user-settings` |
| Route special files | framework names | `+page.svelte`, `+layout.ts`, `+server.ts` |
| Components | PascalCase | `PlayerBar.svelte` |
| Modules, styles, assets, other folders | kebab-case | `audio-player.svelte.ts`, `theme-tokens.css`, `logo-dark.svg` |

The source root itself is named `Src/` (SvelteKit: `kit.files.src = 'Src'`); everything below it follows the table. Outside `Src/` a web project follows the general rule: `Docs/`, `Scripts/`, `Tests/`.

To add another framework, add its convention to this table and a new `webSource` value in `Scripts/CheckNames.mjs`.

Rename with `git mv`. On a case-insensitive file system a case-only rename takes two steps (`git mv a a.tmp && git mv a.tmp A`).

Check: `node <Standards>/Scripts/CheckNames.mjs --repo <Name>` (in CI add `--root <workspace>`). It lists each violation with the suggested name and exits with 1.

### Types and files

- One top-level type per file, named after the file. Records, DTOs, interfaces, and enums with their own meaning get their own file. No catch-all `Models` or `Contracts` files.
- Small types used by one consumer (props, local shapes) stay beside it.

### Asynchronous work

- Never block on async work (`.Result`, `.Wait()`, a sync wrapper).
- Every task or promise has an owner: awaited, returned, or observed with its failures handled. No fire-and-forget.
- Run independent work in parallel. Keep dependent work sequential.

### Tooling

- If a tool can check a rule (`.editorconfig`, analyzer, ESLint, Prettier), the tool enforces it. The text gives the reason and an example.
- Shared config files start with "Generated from Standards. Edit it there." Change `Standards`, then run its sync script. Do not edit them in a project.
- Line endings are LF everywhere (`.gitattributes`: `* text=auto eol=lf`, `.editorconfig`: `end_of_line = lf`).
<!-- END shared:general -->

<!-- BEGIN shared:typescript-svelte (generated from Standards/Agents/TypeScriptSvelte.md; edit it there) -->
## TypeScript and Svelte rules

For handwritten TypeScript, JavaScript, and Svelte. Generated files (OpenAPI types, SvelteKit route types) are never edited by hand. Prettier and ESLint enforce what they can. Rules marked with a rule name are checked by ESLint.

### TypeScript

#### Names

| Element | Style | Example |
| --- | --- | --- |
| Variables, functions, properties, parameters | `camelCase` | `sessionExpiresAt` |
| Types, enums, components | `PascalCase` | `TrackPage`, `PlayerBar` |
| Global constants, fixed limits | `UPPER_SNAKE_CASE` | `TRACK_PAGE_SIZE` |

- No `_` prefix for private members, no `I` prefix for interfaces.
- Functions start with a verb: `validateUpload`, `refreshSession`, `formatDuration`. Do not name a state-changing function `get...`.
- Framework names (`data`, `locals`, `params`, `fetch`) are fine. Name what you derive from them precisely.
- `const` by default, `let` only to reassign, in the smallest scope.

#### Types and control flow

- Braces on every `if`, `else`, and loop, even for one statement (`curly`). One statement per line.
- `===` and `!==` only (`eqeqeq`).
- No nested ternaries. Use a variable that explains the step.
- No `any`, double assertions, or `!` (`no-explicit-any`, `no-non-null-assertion`). An assertion does not validate an HTTP response, cookie, form, or env variable: check it.
- No floating promises (`no-floating-promises`, `no-misused-promises`). A cancelable request takes an `AbortSignal` and passes it on.
- Closed sets are unions of literals. Make `switch` over them exhaustive (`switch-exhaustiveness-check`):

  ```ts
  type RepeatMode = 'Off' | 'One' | 'All';

  function nextRepeatMode(mode: RepeatMode): RepeatMode {
  	switch (mode) {
  		case 'Off':
  			return 'All';
  		case 'All':
  			return 'One';
  		case 'One':
  			return 'Off';
  	}
  }
  ```

- Named types or interfaces instead of tuples. For optional behavior, use an options object, not optional parameters.
- `import type` for type-only imports (`consistent-type-imports`).
- Use generated OpenAPI and SvelteKit types before writing new ones. Let TypeScript infer obvious types, and annotate boundaries.
- `Promise.all` for independent work.

#### Formatting and blocks

The general block rules apply. Prettier fixes whitespace but not grouping.

- Blank line after a closing `}` when more code follows (`@stylistic/padding-line-between-statements`).
- Blank line between import groups, types, constants, and functions. Imports: external first, then project modules.
- Keep one unit of work together. Do not add a blank line between every statement.

```ts
export async function loadTrackPage(options: LoadTrackPageOptions): Promise<TrackPage> {
	const { fetch, accessToken, requestedPage } = options;
	const pageNumber = Math.max(1, requestedPage);

	if (!accessToken) {
		throw new AuthenticationRequiredError();
	}

	const apiClient = createApiClient({ fetch, accessToken });
	const response = await apiClient.GET('/tracks', {
		params: { query: { pageNumber, pageSize: TRACK_PAGE_SIZE } }
	});

	return unwrapApiResponse(response);
}
```

The names above are illustrative.

#### Formatter and linter

- `.prettierrc`: tabs, single quotes, semicolons, no trailing commas, width 100. Do not align with spaces.
- `eslint.config.js` is generated from Standards. Do not disable a rule inline. Fix the code, or change the rule in Standards.
- Run `npm run format` before finishing, then reread each touched function.

### Svelte and SvelteKit

- Svelte 5 only: `$props()`, `$state`, `$derived`, `$effect`. No `export let`, no `$:`, no legacy event syntax.
- `$derived` for computed values. `$effect` only for real synchronization, with cleanup of timers and subscriptions.
- Stable keys in `{#each}`. Keep complex logic out of markup.
- In `<script>`, separate imports, types, props, state, derived values, effects, and handlers with blank lines. Separate `<script>`, markup, and `<style>` the same way.
- Components never handle credentials or import `server/` modules. Get data from `load`, actions, or endpoints, and pass it as props.
- Isolate each user's state in SSR. No sessions, tokens, or personal data in shared mutable singletons.
- Validate and authorize on the server. Hiding a button is not a permission check.
- Keep tokens out of serialized data and JavaScript-readable storage.
- Handle loading, empty, error, and submitting states. Use semantic HTML, labels, visible focus, and keyboard access.

### Adding another framework

React, Vue, or others get their own section here (or their own file in `Agents/` with a matching id in `Repos.json`). Keep the TypeScript part and replace only the framework part.
<!-- END shared:typescript-svelte -->

## Import paths

- Use configured import prefixes instead of relative paths. Do not introduce imports starting with `./` or `../`, including type-only imports and dynamic imports.
- Use the project's `#lib` subpath imports for application modules, for example `import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';`. Keep framework imports under their supported prefixes, for example `import { goto } from '$app/navigation';`.
- This rule also applies to generated route types such as `PageProps`, `PageServerLoad`, and `LayoutProps`. Do not introduce `import type { PageProps } from './$types';`. Use a configured prefix that resolves to the correct route's generated types; if none exists, configure and verify one before using it. Do not assume that `$app/types` or `#lib` exports route-specific types, replace them with weaker generic types, duplicate their definitions, or edit generated files.
- Keep aliases defined in the supported project configuration and consistent across TypeScript, Vite, and tests. Do not invent an unconfigured prefix or import files from `web-player`.

## Naming exceptions and design tokens

- Name the sidebar component **`SideBar`**, with a capital **B**, and store it in `Src/lib/components/layout/SideBar.svelte`. This is an explicit user naming preference. Related changes to filenames, imports, component references, and documentation are intentional and must not be reported as spelling or capitalization errors, reverted, or normalized back to `Sidebar`.

- Keep `sidebar` and `placeholder` as complete words in CSS token names, even when Figma spells them `SideBar` or `PlaceHolder`. Use `--musify-color-bg-sidebar` and `--musify-color-bg-image-placeholder`.

- Figma-derived CSS token names must closely match their Figma variable names: preserve all words and their order, convert `/` and camel-case boundaries to hyphens, and use the `--musify-` prefix. Do not shorten names to `xs`, `sm`, `md`, or invent a different purpose. For example, `Spacing/ExtraExtraSmall` becomes `--musify-spacing-extra-extra-small` and `Spacing/Compact` becomes `--musify-spacing-compact`. Update all aliases and references when renaming a token.

- Application-owned shared sizing contracts may use descriptive role names in `theme/component-tokens.css`; these reflect existing source measurements and do not claim Figma bindings. Keep one-off role variables scoped to their owner. Promote a contract to shared scope only when actual callers consume it.

## Design fidelity

- Prefer **Iconify** for interface icons. Use the matching icon from a consistent collection, with explicit imports of local icon data so SSR works without fetching the Iconify API in the browser. Match the Figma purpose, size, stroke, color, and state; record differences instead of claiming an exact asset match. Keep custom brand artwork as original assets. Use a Figma-exported icon only when Iconify cannot represent that custom artwork accurately, and document the exception.

- Implement only pages, layouts, sections, components, and visual states verified in Figma. Do not invent designs or infer permission to add screens from proposed route names.
- When a required design is missing, report it and leave that visual work pending. Continue independent work backed by available designs. Do not improvise mobile layouts or missing state screens.
- Continue development on the **existing complete Home at port 5184**. The user rejected maintaining a separate reduced Home. The development launcher must serve the real SvelteKit route, retaining illustrative data/sections where integration is incomplete. Use real data and playback when a valid session is available. Keep pending actions visible but inactive, and never submit illustrative IDs to the API or pretend they have playable audio. Explicit fixture mode is development-only; production authentication and API checks stay intact. Do not invent a real featured designation or listening statistics.
- Approved page exception: when login/register is missing, use basic native HTML without custom styles or decorative layout, delegating authentication and registration to the existing Zitadel flow.
- Approved playlist editing exception: reuse the inspected creation form for editing, with prefilled metadata, the existing cover, and Edit playlist / Save changes labels. The user authorized this reuse. Do not disable it again because a separate editing frame is absent, or invent a different layout. Illustrative mode may open the editor for local inspection but must never save changes.
- Approved scrollbar exception: although Figma does not define scrollbar styling, the user requires thin, theme-aware scrollbars in scrollable regions. Use a dark appearance in the dark theme and a white/light appearance in the light theme. Home and NowPlayingQueue have a later user-approved exception: hide their scrollbars while preserving independent native scrolling. SideBar and other scrollable regions keep thin, theme-aware scrollbars. Keep styling in the shared theme layer and prefer `scrollbar-width: thin` where scrollbars are visible. This does not authorize restyling the basic login/register page.
- This application replaces `web-player` and reuses its existing OIDC configuration and API contracts. Keep the implementation independent; adjust registered redirect destinations only when the origin changes.
- When implementing the interface, derive structure and tokens from actual Figma context and keep reusable styles in shared sources within this project.

## Tests

- Test meaningful behaviors and risks: errors, permissions, user isolation, validation, and regressions. Avoid tests that merely mirror the implementation.
- Use Vitest (`npm test`). Test descriptions are written in English.

## Verification and delivery

- Run `bash Scripts/verify.sh` before finishing a change.
- The script runs, in order, and reports every failed step at the end: `sync.mjs --check` for this repository; `npm ci` (only when `CI=true`); `npm run lint`; `npm run check`; `npm test`; and `npm run build`. `npm run test:smoke` is not part of it; run it when changing sessions, permissions, API integration, startup, or compiled server behavior.
- After a change in `Standards`, run `node ../Standards/Scripts/Sync.mjs` (without `--check`) to update the generated files.
- For code changes, run `npm run check`, `npm run lint`, `npm test`, and `npm run build` as appropriate to the scope. Run `npm run test:smoke` when changing sessions, permissions, API integration, startup, or compiled server behavior.
- Documentation-only changes require content and formatting review; they do not require an application rebuild or behavioral tests.
- Do not commit build artifacts.
- Explain what changed, how it was verified, and which real integrations remain pending. Do not claim an external integration was validated when it was only tested with mocks.
- `npm run lint` runs `prettier --check . && eslint .`: Prettier checks formatting and ESLint applies the shared `eslint.config.js` (generated from Standards) to `Src/`, `Tests/`, and the configuration files. ESLint rules are warnings for now, so the command exits 0 while warnings remain; report the warning count of touched files and do not add new warnings.

<!-- BEGIN shared:version-control (generated from Standards/Agents/VersionControl.md; edit it there) -->
## Version control

- Do not add an AI `Co-Authored-By` trailer, or any other AI attribution line, to commit messages or pull request descriptions. Commits carry only the human author.
- Write commit messages in English. Make one logical change per commit.
- Do not bypass hooks or verification (for example `--no-verify`).
- Change only files that belong to the task. Leave unrelated modified files untouched and unstaged.
<!-- END shared:version-control -->
