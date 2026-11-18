# Code conventions for web-app

These instructions apply to the entire WebApp repository. Write code that is easy to read, verify, and maintain, with separate responsibilities, descriptive names, and visual blocks that make the flow clear.

## Scope and architecture

- Implement only capabilities already supported by the existing API. Do not extend backend contracts or simulate missing operations as part of frontend work. Leave unsupported fields blank, keep unsupported actions inactive, and document the gap. In particular, a track creation date is not its favorite-added date, and an unknown album is not a confirmed absence of an album.

- Keep new-song upload and existing-track editing as separate workflows. The upload editor prepares local metadata before `POST /tracks`; it must never be reused as an existing-track update operation. Existing songs use the owner-authorized track update flow and only submit fields supported by the API and inspected design.

- Follow [the architecture guide](docs/architecture.md) for component placement, dependency boundaries, state ownership, and file extraction. It is the detailed source of truth; keep this file as the concise enforceable summary.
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
| `src/routes/`                       | Compose pages and adapt requests and responses. Handlers, actions, and `load` functions coordinate services; extract reusable logic. |
| `src/lib/layout/`                   | Shared layout coordination and navigation state that is independent of individual page rendering.                                    |
| `src/lib/server/`                   | Authentication, sessions, private configuration, API integration, and server-only operations.                                        |
| `src/lib/types/`                    | Shared types without initialization, side effects, or access to secrets.                                                             |
| `src/lib/api/schema.d.ts`           | Generated API contract. Regenerate it with the script; do not edit it manually.                                                      |
| `src/lib/components/`               | Presentation components with well-defined props, events, and states. Create this directory when implementing the interface.          |
| `src/lib/data/`                     | Domain transformations and helpers without side effects. Create when needed.                                                         |
| `src/lib/utils/`                    | Generic utilities without domain knowledge. Do not use it as a catch-all for functions that are difficult to classify.               |
| `src/lib/player/`, `src/lib/theme/` | Playback and theme logic when implemented.                                                                                           |
| `scripts/`, `tests/`                | Development tools and behavioral verification.                                                                                       |

A component receives data and communicates interactions. A route validates context and coordinates an operation. A service understands an external protocol. A pure transformation converts data. Separate these responsibilities when a function performs all of them.

<!-- BEGIN shared:general (generated from Standards/agents/general.md; edit it there) -->
## General rules

These rules apply to every Musify repository and to every language. Language-specific details live in the language rules. Apply them to new and touched code; do not start repository-wide rewrites of existing files unless the task asks for it. Generated files keep their generator's layout and naming, and are never edited by hand.

### Language and written text

- Write all written text in English: code, identifiers, comments, documentation (`AGENTS.md`, README files, plans, guides), error messages, log messages, diagnostics, scripts, configuration text, and commit messages. An explicitly requested exception may use another language.
- Keep official framework, tool, and API contract names unchanged.
- User-facing copy follows the product's localization requirements. It never determines the language of technical text.
- The language of the chat is not regulated by these rules. The language used in a conversation does not change the language of what is written to the repository: do not introduce Spanish or mixed-language documentation, comments, or messages.
- Use the ASCII hyphen (`-`) instead of an em dash (Unicode U+2014) in documentation, comments, developer-facing text, and user-facing copy.

### Code quality and maintainability

- Keep code clean, readable, maintainable, and consistently formatted. Prefer clear, maintainable solutions over quick workarounds, and avoid unnecessary duplication and unjustified complexity.
- Apply the Single Responsibility Principle. Separate validation, data access, transformations, state changes, transport, and presentation into readable logical blocks and focused methods, modules, or components. Avoid classes, methods, and files that take on unrelated responsibilities, and layers that only forward calls.
- Create files, directories, and abstractions only for a real responsibility or reuse. Avoid empty scaffolding, one folder per class, catch-all directories, and duplicated models or DTOs.
- Use descriptive names for variables, methods, classes, and properties. Avoid ambiguous names such as `x`, `tmp`, `aux`, `obj`, `res`, `cfg`, or `val` when a more precise meaning exists.
- Boolean names express a condition (`isLoading`, `hasSession`, `canUpload`). Avoid unnecessary negation and names that leave the meaning of `true` unclear.
- Include units in names when ambiguity is possible (`timeoutMilliseconds`, `durationSeconds`, `sizeBytes`).
- Name significant limits, durations, and domain values. Avoid scattered magic numbers and repeated configuration strings, but do not extract trivial literals into constants unless that adds meaning.
- Avoid nested conditional expressions, excessive chaining, and operators that hide side effects or branching. Introduce intermediate variables when they explain an operation's meaning.
- Prefer early returns for validation and error cases to reduce nesting.
- Do not mutate arguments or shared data unless mutation is an explicit part of the function's responsibility.
- Handle errors at the appropriate layer and keep useful diagnostic information. Do not replace failures with empty data, and do not catch exceptions only to ignore them. Expected or recoverable failures need explicit recovery.
- Keep one consistent style across the repository. Introduce a different pattern only when there is a clear technical reason, and document that reason.
- Review both file boundaries and function responsibilities before completing a change. Refactor violations in the touched feature instead of repeating them. Existing violations are not a precedent for new code.
- Never commit secrets, signing keys, `.env` files, tokens, or real connection strings. Use placeholders in samples and documentation, and never log credentials.

### Data modeling

- Make required data non-nullable by default. Do not make a field nullable or optional merely because a different operation does not use it.
- Use `null` only for meaningful absence in the domain or lifecycle, such as a missing related entity, an unsuccessful lookup, or no current queue entry. Document the meaning when it is not obvious.
- Do not replace `null` with empty strings, empty ids, fake objects, arbitrary defaults, or null-forgiving assertions. An empty collection is valid only when it represents a real empty result; it is not a substitute for required input. Use a default value only when the default is defined behavior, such as starting without shuffle.
- Model distinct operations with specific typed payloads or discriminated unions; keep only genuinely shared metadata in a common envelope. Avoid one request type with many mutually exclusive optional fields, because it hides invariants and permits invalid combinations.
- For partial changes, distinguish unchanged from explicitly cleared with a specific change or operation model, not by making every property nullable.
- Reject missing or null required input at the boundary, and update generated client contracts when a model changes.
- Model finite, application-defined sets (operation types, visibility, states, modes, sources, placements, upload stages, and other discriminators) as enums in C# or unions of string literals in TypeScript, never as free strings or collections of allowed strings. Use one enum or union per concept, and do not reuse a generic one for unrelated concepts. Reserve strings for real text, identifiers, and externally open-ended values.
- Convert external text and wire values into those closed types at one clearly defined boundary, validate input from clients and external data (including undefined numeric values and invalid defaults), and preserve existing wire and persistence contracts when introducing them.
- Give grouped values a name and a type that can evolve (a `record` in C#, a named type in TypeScript) instead of positional tuples.
- Do not use optional parameters to hide cases, and do not make a parameter nullable when a plain value already expresses "none". Cancellation is always passed explicitly.

### Comments

- Write comments only when they are strictly necessary: a decision, constraint, workaround, or non-obvious reason that the code and its names cannot express. Do not write documentation comments by default.
- Never write a comment that narrates what the next line does. Comments do not replace blank-line separation or good names.

### Logging

- Log what matters for diagnosing the application, at the right level: `Debug` for development detail (request flow, state transitions), `Information` for expected significant events (sign-in, upload completed, playback session started), `Warning` for recoverable problems (a retry, a fallback, an ignored stale response, an authorization failure), and `Error` for failures that the user sees or that lose data, always with the exception.
- Use structured message templates with named placeholders, never string interpolation. Name the entity and its id in the message.
- Never log tokens, passwords, authorization codes, or other secrets.

### Blocks and formatting

Code must never be a dense sequence of statements without spacing. Formatters normalize whitespace but do not decide which statements belong together: whoever writes the code must write that separation, in every change, including small edits.

- Write one statement per line. Never join statements with `;` on one line.
- Inside a function, separate conceptual steps with one blank line: read inputs, validate, load data, check existence and ownership, change state, perform the external operation, save or publish, and build or return the result.
- Keep the statements of one step together. Do not put a blank line between every statement, and do not put a whole function in one block. Do not add meaningless intermediate variables just to imitate an example.
- Leave a blank line after the closing `}` of a block (`if`, loops, `try`, and so on) when another statement follows in the same scope. `else`, `catch`, `finally`, and the `while` of a `do` loop stay attached to their block.
- Separate a guard clause (an early `return` or `throw`) from the code it protects, and leave a blank line before the final `return` when it follows a different step. A function with only one step needs none.
- Use exactly one blank line between blocks. No consecutive blank lines, and no blank line right after `{` or right before `}`.
- Write long argument lists, conditions, object initializers, collection literals, and call chains across several lines, one argument or clause per line, when a line passes the line width of the language or when that makes the parts easier to read.
- Before finishing, reread every touched function as a whole and check its blocks. Passing the formatter or the linter does not mean the code is well organized.

### Types and files

- Keep one top-level type per file, named after the file. Independently meaningful records, DTOs, interfaces, and enums also have their own named files. Do not collect unrelated types in generic `Contracts` or `Models` files.
- Keep small, consumer-specific data shapes and component prop types beside their consumer.

### Asynchronous work

- Never block on asynchronous work (`.Result`, `.Wait()`, `.GetAwaiter().GetResult()`, or an equivalent).
- Every task or promise has an owner: it is awaited, returned, or deliberately observed with its failures handled. No fire-and-forget work with unobserved exceptions.
- Run independent operations in parallel when useful. Keep operations sequential when they depend on earlier results, permissions, or state changes.

### Tooling

- A rule that a tool can check is enforced by that tool (`.editorconfig`, analyzers, ESLint, Prettier). The text explains why and gives the example; the tool makes it stick.
- The shared configuration files carry the header "Generated from Standards. Edit it there." Do not edit them in a project repository; change `Standards` and run its sync script.
- Line endings are LF in every repository, enforced by `.gitattributes` (`* text=auto eol=lf`) and `end_of_line = lf` in `.editorconfig`.
<!-- END shared:general -->

<!-- BEGIN shared:typescript-svelte (generated from Standards/agents/typescript-svelte.md; edit it there) -->
## TypeScript and Svelte rules

These rules apply to handwritten TypeScript, JavaScript, and Svelte code. Generated files (such as the OpenAPI schema types and SvelteKit's generated route types) are never edited by hand. Prettier and ESLint enforce what they can; the rules below explain the intent.

### Names and variables

- Use `camelCase` for variables, functions, properties, and parameters, `PascalCase` for types, enums, and components, and `UPPER_SNAKE_CASE` for global configuration constants and fixed limits. Follow existing file naming conventions.
- Follow [Microsoft's TypeScript coding guidelines](https://github.com/microsoft/TypeScript/wiki/Coding-guidelines) where they fit this SvelteKit project. Do not prefix TypeScript private properties or methods with `_`, and do not add an `I` prefix to interface names. Keep this project's explicit Svelte, import, constant, and Prettier rules; do not apply unrelated conventions from the TypeScript compiler repository.
- Prefer descriptive names such as `authSettings`, `authorizationUrl`, `sessionExpiresAt`, `pageNumber`, `trackItems`, and `isSubmitting`. Framework conventions such as `data`, `locals`, `fetch`, and `params` are valid; name variables derived from them precisely.
- Name functions with verbs that describe their operation: `validateUpload`, `createApiClient`, `refreshSession`, and `formatDuration`. Do not use `get...` for a function whose main effect is to modify state.
- Boolean names express a condition (`isLoading`, `hasSession`, `canUpload`). Include units when ambiguity is possible (`timeoutMilliseconds`, `durationSeconds`, `sizeBytes`, `expiresAtSeconds`).
- Use `const` by default and `let` only for reassignment. Keep variables close to their use and within the smallest appropriate scope.
- Name significant limits, durations, and domain values. Do not extract trivial literals into constants unless that adds meaning.

### Functions, types, and control flow

- Each function performs one coherent task. Separate validation, transformation, and external effects when combining them makes an operation hard to understand or test.
- Prefer early returns for validation and error cases to reduce conditional nesting.
- Always use braces in `if`, `else`, loops, and control blocks, even for a single statement. Do not compress multiple operations onto one line (`curly: all`, `@stylistic/max-statements-per-line`).
- Compare with `===` and `!==` only (`eqeqeq`).
- Avoid nested ternaries, excessive chaining, and operators that hide side effects. Introduce intermediate variables when they explain an operation's meaning.
- Define types for relevant props, inputs, and outputs. Use generated SvelteKit and OpenAPI types before creating duplicate contracts. Let TypeScript infer obvious types; annotate boundaries and contracts when it improves clarity.
- Do not use `any`, double assertions, or non-null assertions (`!`) to silence type problems (`no-explicit-any`, `no-non-null-assertion`). Validate external data and narrow types with actual checks. A TypeScript assertion does not validate an HTTP response, cookie, form, or environment variable.
- Do not leave promises unhandled: await them, return them, or handle their failures explicitly (`no-floating-promises`, `no-misused-promises`). Make cancelable requests accept an `AbortSignal` and pass it to the underlying call, so cancellation is always explicit.
- Model closed sets of values (states, modes, kinds, visibility) as unions of string literals, not free `string` values. Convert wire values into the union at the boundary, and make `switch` statements over a union exhaustive (`switch-exhaustiveness-check`).
- Use named types or interfaces for grouped values instead of positional tuples. Do not use optional parameters to hide cases; declare separate functions or an explicit options object.
- Use `import type` for type-only imports (`consistent-type-imports`).
- Do not mutate arguments or shared data unless mutation is an explicit part of the function's responsibility.
- Handle errors at the appropriate layer and retain useful diagnostic information. Do not replace failures with empty data or catch exceptions only to ignore them. Expected or recoverable failures need explicit recovery.
- Run independent operations in parallel when useful (`Promise.all`). Keep operations sequential when they depend on earlier results, permissions, or state changes.

### Formatting and separation into blocks

Code **must not appear as a dense sequence of statements without spacing**. Prettier normalizes formatting but does not decide which statements form a conceptual unit: whoever writes the code must write that separation. These rules apply to every model and every change, including small edits.

- Write one statement per line.
- Leave a blank line after the closing `}` of a block (`if`, loops, `try`, and so on) when another statement follows in the same scope (`@stylistic/padding-line-between-statements`). `else`, `catch`, and `finally` stay attached to their block.
- Separate a guard clause (an early `return` or `throw`) from the code it protects, and leave a blank line before the final `return` when it follows a different step.
- Use a blank line between import groups, type declarations, constants, functions, and different sections.
- Group imports by origin and responsibility: external dependencies and framework modules, then project modules using configured prefixes. Keep related imports together and avoid unnecessary single-line groups.
- Inside a function, separate conceptual steps with a blank line: read inputs, validate, transform, perform an external operation, and construct or return the result.
- Separate a variable declaration from the following control block when it begins another stage of the flow. Separate validation from subsequent processing and processing from the final return.
- Keep declarations that form one unit of work together. Do not insert a blank line between every variable or statement.
- Use a single blank line between blocks. Avoid consecutive blank lines, blank lines at the start or end of a block, and decorative spacing.
- Write long objects, argument lists, arrays, and conditions across multiple lines when it makes their parts easier to understand. Let Prettier handle the exact wrapping.
- In Svelte `<script>` blocks, separate imports, types, props, state, derived values, effects, and handlers. Separate `<script>`, `<svelte:head>`, markup, and `<style>` with a blank line.
- In markup, write nested structural blocks across multiple lines and separate major sections. Do not compress an entire section, form, or conditional block onto a single line.
- Comments do not replace spacing or good names. Explain decisions, constraints, and non-obvious reasons; avoid comments that simply narrate the next statement.

Expected style:

```ts
export async function loadTrackPage(options: LoadTrackPageOptions): Promise<TrackPage> {
	const { fetch, accessToken, requestedPage } = options;
	const pageNumber = Math.max(1, requestedPage);

	if (!accessToken) {
		throw new AuthenticationRequiredError();
	}

	const apiClient = createApiClient({ fetch, accessToken });
	const trackResponse = await apiClient.GET('/tracks', {
		params: {
			query: {
				pageNumber,
				pageSize: TRACK_PAGE_SIZE
			}
		}
	});

	const trackPage = unwrapApiResponse(trackResponse);

	return trackPage;
}
```

The types, exception, and constant above are illustrative, not existing APIs. The example separates inputs, validation, the request, and the result. Do not add meaningless intermediate variables just to copy its structure.

### Formatter and linter configuration

- Follow `.prettierrc`: tabs for indentation, single quotes in JavaScript and TypeScript, semicolons, no trailing commas, and a target line width of 100 characters. The Svelte plugin formats Svelte files. Do not align columns manually with spaces or change these rules during unrelated work.
- ESLint (`eslint.config.js`, generated from Standards) enforces the rules above that a tool can check. Do not disable a rule inline to get past it; fix the code or change the rule in `Standards`.
- Apply `npm run format` when finishing. Then reread every touched function and component as a whole and review conceptual separation: passing Prettier and ESLint does not guarantee well-organized code. Avoid formatting or refactoring files unrelated to the task.

### Svelte and SvelteKit

- Use Svelte 5: `$props()`, `$state`, `$derived`, and `$effect`. Do not introduce `export let`, reactive `$:` declarations, or legacy event syntax.
- Use `$derived` for computed values. Reserve `$effect` for necessary synchronization or effects, and clean up subscriptions, timers, and resources when appropriate.
- Use stable keys in `{#each}` blocks. Give handlers clear names and keep complex logic out of markup.
- Components must not manage credentials or import `server/` modules. Obtain data through `load`, actions, or endpoints and pass it through props.
- Isolate each user's state during SSR. Do not store sessions, tokens, or personalized data in mutable singletons shared across requests.
- Validate and authorize on the server. Disabling a button or hiding an action in the browser does not replace permission checks.
- Keep API and identity-provider tokens out of serialized data and JavaScript-accessible storage. Do not log credentials.
- Account for loading, empty, error, and submitting states. Use semantic HTML, labels, visible focus, and keyboard-accessible controls.
<!-- END shared:typescript-svelte -->

## Import paths

- Use configured import prefixes instead of relative paths. Do not introduce imports starting with `./` or `../`, including type-only imports and dynamic imports.
- Use the project's `#lib` subpath imports for application modules, for example `import PlaylistEditor from '#lib/components/playlists/PlaylistEditor.svelte';`. Keep framework imports under their supported prefixes, for example `import { goto } from '$app/navigation';`.
- This rule also applies to generated route types such as `PageProps`, `PageServerLoad`, and `LayoutProps`. Do not introduce `import type { PageProps } from './$types';`. Use a configured prefix that resolves to the correct route's generated types; if none exists, configure and verify one before using it. Do not assume that `$app/types` or `#lib` exports route-specific types, replace them with weaker generic types, duplicate their definitions, or edit generated files.
- Keep aliases defined in the supported project configuration and consistent across TypeScript, Vite, and tests. Do not invent an unconfigured prefix or import files from `web-player`.

## Naming exceptions and design tokens

- Name the sidebar component **`SideBar`**, with a capital **B**, and store it in `src/lib/components/layout/SideBar.svelte`. This is an explicit user naming preference. Related changes to filenames, imports, component references, and documentation are intentional and must not be reported as spelling or capitalization errors, reverted, or normalized back to `Sidebar`.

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

- Run `bash scripts/verify.sh` before finishing a change. CI (Gitea Actions, `.gitea/workflows/ci.yml`) runs the same script on every push to `master` and on every pull request. It checks out Standards into `_standards` using the `MUSIFY_IC_STANDARDS_TOKEN` secret (a token with read access to the Standards repository, needed because the repository is private); without the secret the sync check is skipped with a message and the rest still runs.
- The script runs, in order, and reports every failed step at the end: `sync.mjs --check` for this repository; `npm ci` (only when `CI=true`); `npm run lint`; `npm run check`; `npm test`; and `npm run build`. `npm run test:smoke` is not part of it; run it when changing sessions, permissions, API integration, startup, or compiled server behavior.
- After a change in `Standards`, run `node ../Standards/scripts/sync.mjs` (without `--check`) to update the generated files.
- For code changes, run `npm run check`, `npm run lint`, `npm test`, and `npm run build` as appropriate to the scope. Run `npm run test:smoke` when changing sessions, permissions, API integration, startup, or compiled server behavior.
- Documentation-only changes require content and formatting review; they do not require an application rebuild or behavioral tests.
- Do not commit build artifacts.
- Explain what changed, how it was verified, and which real integrations remain pending. Do not claim an external integration was validated when it was only tested with mocks.
- `npm run lint` runs `prettier --check . && eslint .`: Prettier checks formatting and ESLint applies the shared `eslint.config.js` (generated from Standards) to `src/`, `tests/`, and the configuration files. ESLint rules are warnings for now, so the command exits 0 while warnings remain; report the warning count of touched files and do not add new warnings.

<!-- BEGIN shared:version-control (generated from Standards/agents/version-control.md; edit it there) -->
## Version control

- Do not add an AI `Co-Authored-By` trailer, or any other AI attribution line, to commit messages or pull request descriptions. Commits carry only the human author.
- Write commit messages in English. Make one logical change per commit.
- Do not bypass hooks or verification (for example `--no-verify`).
- Change only files that belong to the task. Leave unrelated modified files untouched and unstaged.
<!-- END shared:version-control -->
