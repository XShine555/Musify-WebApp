# Revisión de código del WebApp (2026-12-14)

Revisión estática de `WebApp/src` (unas 36 000 líneas sin contar el esquema generado). No se cambió código. Las rutas son relativas a `WebApp/src`.

Prioridades: **P1** = bug o riesgo real · **P2** = duplicación o responsabilidad mal ubicada con coste alto · **P3** = limpieza o legibilidad.

> Nota: AGENTS.md pide la documentación técnica en inglés. Este informe está en español porque se pidió así; tradúcelo o bórralo antes de hacer commit.

---

## 1. Bugs y riesgos (P1)

| #    | Dónde                                                             | Problema                                                                                                                                                                                                                                                                                                                               | Propuesta                                                                                                                                     |
| ---- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1  | `lib/components/ui/Dropdown.svelte` (`.trigger`)                  | El trigger por defecto tiene `outline: none` y solo la variante `inline-trigger` define `:focus-visible`. Con teclado, el foco es **invisible** en todos los selects.                                                                                                                                                                  | Mover la regla `:focus-visible` a `.trigger` en general.                                                                                      |
| 1.2  | `package.json` `imports`                                          | `"#lib": "./src/lib/index.js"`, pero el archivo es `index.ts` (y solo contiene el comentario del scaffold). El alias está roto.                                                                                                                                                                                                        | Borrar `lib/index.ts` y la entrada `#lib`.                                                                                                    |
| 1.3  | `eslint.config.js` + `tsconfig.json`                              | Solo se usa `tseslint.configs.base`, sin `no-unused-vars`, y tsconfig no tiene `noUnusedLocals`. Por eso nadie avisa de imports muertos: `lib/data/home.ts` importa `formatTrackDuration` y `toCatalogTrack` y no los usa. `'static/'` aparece dos veces en `globalIgnores`.                                                           | Activar `@typescript-eslint/no-unused-vars` (o `noUnusedLocals`/`noUnusedParameters`) y quitar el ignore duplicado.                           |
| 1.4  | `lib/components/upload/UploadSongRow.svelte:189`                  | `:global(.remove-icon) { … }` está en la raíz del `<style>`, sin scope, así que afecta a **cualquier** `.remove-icon` de la app (SongTable también usa esa clase).                                                                                                                                                                     | `.icon-action :global(.remove-icon)`.                                                                                                         |
| 1.5  | `hooks.ts` (`reroute`)                                            | Lista escrita a mano de rutas que no distinguen mayúsculas. Faltan `admin/*`, `mixes`, `notifications`, `now-playing`, `api/admin/*`, `api/notifications/*`, `api/music`, `api/playback/*`… El comportamiento es incoherente (`/Music` funciona y `/Admin` da 404) y se desincroniza en silencio.                                      | Decidir: o se quita la función, o se generaliza (pasar a minúsculas todo segmento que no sea parámetro) con un test que recorra `src/routes`. |
| 1.6  | `lib/server/oidc.ts` `requestRefreshedSession`                    | `catch { return null; }` se traga cualquier error (red, configuración, Zitadel caído) y cierra la sesión sin dejar log. AGENTS.md: "Never catch only to ignore".                                                                                                                                                                       | Registrar un `Warning` (sin tokens) y distinguir un `invalid_grant` de un fallo transitorio.                                                  |
| 1.7  | `routes/(app)/+layout.svelte:500`, `admin/songs/+page.svelte:207` | Se pasa `new AbortController().signal`: una señal que nunca se aborta, así que la petición no se cancela al desmontar.                                                                                                                                                                                                                 | Usar un controlador del componente y abortarlo en el cleanup.                                                                                 |
| 1.8  | Mensajes en español                                               | `lib/server/api-client.ts`, `artwork.ts`, `config.ts`, `oidc.ts`, `routes/api/listens/[id]/progress`, `routes/auth/*`, `routes/(app)/+page.server.ts` ("Los datos de Home…") y **texto de UI** en `AlbumCard.svelte:316-319` ("Se añadió…", "No se pudo…"). El resto de la UI está en inglés, así que el usuario ve mezcla de idiomas. | Unificar en inglés.                                                                                                                           |
| 1.9  | `lib/components/ui/SwitchField.svelte`                            | La etiqueta es un `<p>`: al hacer clic en el texto el switch no cambia. Solo tiene `aria-label`.                                                                                                                                                                                                                                       | Envolver en `<label>` o usar `aria-labelledby` y hacer clicable el texto.                                                                     |
| 1.10 | `docs/pending-work.md`                                            | Dice que la administración es de solo lectura y que guardar y borrar están inactivos, pero `lib/admin/changes.ts`, `server/admin.ts` (`changeAdmin*`, `deleteAdminResource`) y las páginas ya guardan y borran. La documentación está desfasada.                                                                                       | Actualizar la tabla.                                                                                                                          |

---

## 2. Duplicación con coste alto (P2)

### 2.1 Boilerplate de los endpoints BFF (`routes/api/**`)

Cifras medidas:

- `request.headers.get('origin') !== url.origin`: **27** veces.
- `'Cache-Control': 'private, no-store'`: **48**.
- `await request.json()` / `readJsonBody`: **21**. Hay una `readJsonBody` local en tres archivos.
- `status >= 400 && status <= 599 ? status : 502`: **11**, entre rutas y `lib/server`.
- `if (!locals.user) error(401, …)` en casi todos los endpoints.

**Propuesta:** un `lib/server/endpoint.ts` con `requireMutation(event)`, que devuelva usuario y cliente tras comprobar 401 y origen; `readJsonBody(request, message)`, `privateJson(data)`, `noContent()` y `toUpstreamStatus(status)`. La comprobación de origen también podría hacerse una sola vez en `hooks.server.ts` para cualquier método no seguro bajo `/api/`.

### 2.2 Validadores repetidos

- UUID: regex copiada **5** veces (`data/upload.ts`, `data/playback.ts`, `server/notifications.ts`, `server/admin.ts`, `routes/api/likes/toggle`). Encima se llama `isUploadIntentId` y se usa **54** veces para ids de playlist, álbum o pista, que no tienen nada que ver con subidas.
  → `lib/data/ids.ts` con `isUuid()` / `isApiUserId()`.
- Id de usuario `/^[1-9]\d{0,18}$/` + `BigInt(...) > 9223372036854775807n`: **7** veces (`server/profile.ts`, `discovery-search.ts`, `user-search.ts`, `music.ts`, `tracks.ts`, `admin.ts`).
- `MAX_API_PAGE_NUMBER = 2147483647` en 3 archivos. `readSearchParameters` (`server/search.ts`) duplica `readPageNumber` (`server/pagination.ts`).
- `isNonnegativeInteger` idéntica en `server/search.ts` y `server/user-search.ts`. La validación de paginación (`hasNextPage`, `hasPreviousPage`, `totalItemCount`) también está copiada en ambos.
- `isRecord` está en 4 archivos e `isCatalogTrack` en 2 (`data/search.ts`, `player/library.ts`), casi iguales.
- `AUDIO_STATUSES` está en `data/music.ts` (dos veces: la constante y otra lista literal en `toManagedTrack`) y otra vez en `server/music.ts`.
- `type ApiClient = ReturnType<typeof createTypedApiClient>` se redeclara en **12** módulos. → Exportarlo una vez desde `api-client.ts`.

### 2.3 URLs de portada construidas a mano

`/api/{kind}/{id}/cover?size=…` aparece **13** veces (`data/home.ts` ×2, `data/tracks.ts`, `data/playlists.ts`, `data/albums.ts`, `data/admin.ts` `toAdminCoverSrc`, `data/artwork.ts`, `player/remote-playback-controller.ts`…). Además unas usan template literal y otras concatenación.
→ Una sola función `coverPath(kind, id, size)` en `data/artwork.ts`. `ArtworkSize` y `ALLOWED_SIZES` (`server/artwork.ts`) deberían salir de la misma constante `as const`.

### 2.4 Reserva de portada triplicada

`reserveAlbumCover` (`server/albums.ts`), `reserveTrackPicture` (`server/tracks.ts`) y `reservePlaylistCover` (`server/playlists.ts`) hacen lo mismo: validar `{fileType, contentType, expectedSizeBytes}`, llamar al endpoint y validar `intentId`, `contentType`, `expiresInSeconds` y una URL http(s) sin credenciales ni hash. Cada una tiene una variante distinta y la de álbum es la más débil: hace un cast sin comprobar tipos y no compara la extensión.
→ `readCoverReservationRequest()` + `parseCoverReservation()` compartidos. La comprobación de URL de subida también se repite en `data/upload.ts`.

### 2.5 Mapeo tipo de recurso → segmento de ruta, en 4 sitios

`lib/admin/changes.ts` `toRouteKind`, `lib/admin/collections.ts` (`${kind}s`, otra técnica), `server/admin.ts` `readRouteResourceKind` (la inversa) y `data/admin.ts` `toAdminCoverSrc`.
→ Una tabla en `types/admin.ts` o `data/admin.ts`.

### 2.6 `server/admin.ts` (746 líneas)

- 15 funciones casi idénticas: `loadAdminXPage`, `pageAdminXFixture` y `loadAdminX` para cinco listas. Se pueden sustituir por un `loadAdminList(source, query, { fixture, api })` genérico.
- Mezcla lectura, mutaciones y paginado de fixtures. → Separar `admin-mutations.ts`.
- `readAdminCollectionId` se usa para validar ids de **canciones** (`readTrackIds`, `readAdminResource`), así que el nombre engaña. → `readUuid`.
- `USER_ID_PATTERN` (ids de texto) existe solo porque los fixtures usan ids no numéricos: el fixture condiciona la validación real.
- `AdminAccess.user: unknown`.

### 2.7 `routes/(app)/+layout.svelte` (810 líneas, "god component")

Hoy hace todo esto:

1. Montar playback y notificaciones con polling.
2. Unas **170 líneas de arrays de enlaces** (app, admin, bottom bar, admin bottom bar, back-to-app).
3. **~100 líneas** de despacho de acciones del menú contextual (`runContextMenuAction`). La condición `!data.isIllustrative && item.track.playbackAvailable !== false` se repite 3 veces.
4. Flujo completo de borrar playlist, quitar canción de playlist y añadir a playlist. Esta última con un `fetch` en línea que envía `trackIds`.
5. Escribir la cookie del sidebar a mano (`max-age=31536000` mágico).

Más problemas en el mismo archivo:

- 15 alias `const x = $derived(routeMetadata.x)` que no aportan nada.
- `isLiked` y `likePending` copiados entre la cola y `PlayerBar`.
- Props que siempre son constantes: `searchPending={false}`, `profilePending={false}`, `pendingActions`.
- Redirección a login con `window.location.assign('/auth/login?returnTo=…')` sin `resolveHref`, mientras el servidor usa `/auth?returnTo=…` (`server/api.ts`). Hay dos URLs distintas para lo mismo.

**Propuesta:**

- Arrays de navegación → `lib/layout/navigation.ts`, que ya calcula `routeMetadata`.
- Acciones de reproducción y menú → una clase `MusicCommands` en `lib/player/` o `lib/collections/`, que reciba `PlaybackSession`, `isIllustrative` y la función de login.
- Borrado y quitar canción → ver 2.8.
- Cookie del sidebar → helper junto a `SIDEBAR_COOKIE`.

### 2.8 Flujos de playlist duplicados entre layout y `PlaylistView`

`deletePlaylist`, `removePlaylistSong` y el estado `busy/uncertain/errorMessage` de `PlaylistDeletionConfirmation` están implementados dos veces (`+layout.svelte` y `components/playlists/PlaylistView.svelte`).
→ Una clase `PlaylistDeletionFlow` / `PlaylistTrackRemovalFlow` en `lib/playlists/` que se apoye en `PlaylistMutationCoordinator`.

### 2.9 Menú contextual duplicado: `AlbumCard.svelte` (685 líneas)

`AlbumCard` reimplementa entero el menú contextual de `collections/MusicContextMenu.svelte`: posicionamiento con submenú izquierda o derecha, cierre por pointerdown, focusin, Escape y resize, apertura de submenú con temporizador de 120 ms y navegación con flechas. Además hace `fetch` directo y tiene los textos en español.
→ Que `MusicContextMenu` acepte `{ kind: 'album' }`, o extraer un `ContextMenuSurface` con el posicionamiento y la dismissal. `AlbumCard` debería quedarse en unas 150 líneas de presentación.
Bonus: el tipo `AlbumCard` (`data/albums.ts`) y el componente `AlbumCard` comparten nombre, lo que obliga a `import type { AlbumCard as Album }`. → Renombrar el tipo a `AlbumSummary`.

### 2.10 Modales: tres implementaciones

- `ui/EditDialog.svelte` y `ui/AlertModal.svelte` copian `FOCUSABLE_SELECTOR`, el trap de Tab, el foco inicial con `restoreFocus`, el backdrop y los estilos de caja.
- `playlists/PlaylistEditor.svelte` usa un `<dialog>` nativo con `showModal()` (otra técnica), un id fijo `playlist-editor-heading` en vez de `$props.id()`, no reutiliza `TextField`/`SwitchField`/`CoverField` y reimplementa la preview con `URL.createObjectURL`, que ya existe en `utils/object-url-preview.svelte.ts`. `docs/architecture.md` dice que `EditDialog` es el shell compartido.
- Los z-index son mágicos: 20000, 20001, 10000, 1000, 100 y 90.

→ Pasar todo a `<dialog>` + `showModal()`, que da el top layer y el foco inerte de serie y elimina el trap manual y los z-index, o extraer un `trapFocus` attachment y un `ModalFrame`. Definir los z-index como tokens.

### 2.11 Errores con `window.alert`

`PlaylistEditor.svelte:71`, `PlaylistView.svelte:259,297` y `routes/(app)/upload/+page.svelte:76`. Ya existe `AlertModal` y el resto de la app usa mensajes en línea o live regions.

### 2.12 Paginación infinita reimplementada

`routes/(app)/search/+page.svelte` (líneas 225-345) escribe dos veces, para canciones y para usuarios, la misma lógica que `utils/infinite-pages.svelte.ts`: AbortController, isLoading, hasError, dedupe… La de usuarios además no deduplica.
Además hay **tres** formas de página: `ItemPage` (`totalItemCount`), `SearchPage`/`SearchUserPage` (`hasNextPage`) y `NotificationPage`. Y `parseSearchPage` y `parseSearchUserPage` son el mismo código con otro nombre de campo.
→ Que `InfinitePages` acepte `hasNextPage` y que exista un parser genérico.

### 2.13 Páginas de administración

`admin/{songs,playlists,albums,users,activity-log}/+page.svelte` repiten la misma estructura: `UrlSearchText` + `Streamed` + `InfinitePages` + `showPage`. Songs, playlists y albums repiten también el estado de borrado (`deletedX`, `deletionReason`, `deleteAction`, `open/close/deleteX`) y `describeCover`.
→ Un `createAdminList()` y una clase `AdminDeletion<T>`.

### 2.14 Formateo de tiempo

`PlayerBar.svelte:104` `formatTime` y `now-playing/+page.svelte:57` `formatTime` son la misma función, y ya existe `formatTrackDuration` en `data/tracks.ts`. `CollectionHeader.svelte:62` también hace su propio `padStart`. Hay además tres formateadores de fecha distintos (`formatAddedDate`, `formatActivityDate` con `toLocaleDateString` en cada llamada, y `describeAge`).

### 2.15 Dos debounces de búsqueda

`TopBar.svelte` (400 ms, `setTimeout` propio) y `utils/url-search-text.svelte.ts` (300 ms). → Reutilizar uno con una constante compartida.

---

## 3. Responsabilidades mal ubicadas (P2/P3)

- **Componentes que hacen IO** (las reglas piden que solo informen de interacciones): `music/SongEditDialog.svelte:111` y `music/CoauthorField.svelte:69` hacen `fetch` directo, igual que `admin/AdminCollectionSongs.svelte:98` y `albums/AlbumCard.svelte`. `ui/LoadError.svelte` llama a `invalidateAll` y `ui/EmptyState.svelte` hace `goto`. → Mover las llamadas a `lib/tracks/`, `lib/admin/` y `lib/playlists/`, y pasar callbacks.
- **`ui/IconButton.svelte` conoce páginas concretas:** tiene las variantes `playlist-play`, `playlist-shuffle`, `collection-play`, `collection-action` y además un segundo eje `presentation` (`player-transport`, `player-target`) que se solapa con `variant`. Un primitivo de UI no debería saber qué es una playlist. → Variantes por forma (`filled`, `circle`, `ghost`) más tamaño, y que cada página ajuste con custom properties.
- **Estilos que atraviesan componentes con `:global`:**
  - `routes/(app)/albums/create/+page.svelte:649` oculta el player del shell con `:global(.shell:has(.mobile-creation) .player)`. Una página no debería conocer el DOM interno de `AppShell`. → Prop o contexto `hidePlayer`.
  - `TopBar.svelte:221` (`.profile-menu`), `upload/+page.svelte:314` (`.page-header`) y `albums/+page.svelte:164` (`.empty-state`) apuntan a clases internas de hijos.
  - `PlayerBar.svelte:373-387` escala `svg path` con factores como `scale(1.224553, 1.150266)` para imitar el tamaño de Figma. Es frágil: si cambia el icono, se rompe.
- **`global.css`** contiene clases de componentes concretos (`.music-context-menu-positioner`, `.cover-picker`). Además JS lee `--musify-context-menu-gap` y `--musify-menu-viewport-gutter` con `getComputedStyle` en tres componentes (`AlbumCard`, `MusicContextMenu`, `PlaylistPicker`). → Constantes TS compartidas.
- **`AppShell.svelte`** importa todo el CSS de tema global (tokens, fonts, tablas, motion). Eso es responsabilidad del layout raíz, que ya importa `global.css`.
- **`lib/data/sidebar.ts`** solo contiene nombres de cookie y no es una transformación de dominio. **`types/layout.ts`** exporta un `Symbol` (valor, no tipo). **`types/auth.ts`** define `Session` con tokens fuera de `server/`.
- **`lib/data/upload.ts`** es el dueño de `GENRES`, `isGenre` y `canAddGenre`, que usan búsqueda, música, admin y edición, mientras `genre-display.ts` va aparte. → `data/genres.ts`.
- **`lib/server/api.ts` frente a `api-client.ts`:** el primero reexporta `unwrapApiResponse` (capa de reenvío, prohibida en AGENTS.md). Unos módulos importan de uno y otros del otro. `server/tracks.ts` crea **su propio** `createClient` porque "el snapshot OpenAPI no incluye `/tracks/upload-picture`". → Regenerar el esquema (`npm run gen:api`) y borrar el parche de tipos.
- **`server/authorization.ts`** construye la URL de autorización OIDC. El nombre se confunde con permisos. → Fusionarlo en `oidc.ts`.
- **`env.ts`** declara cada variable con `schema: (v) => v`, sin validar nada, y la validación real está en `config.ts`. → Validar en el schema (URL http(s), `SESSION_SECRET.length >= 32`).
- **`hooks.server.ts`:**
  - Crea el codec y hace el digest SHA-256 en **cada petición**. Puede memorizarse.
  - El margen de refresco `+ 30` es un número mágico.
  - Anidación de 4 niveles. → Extraer `restoreSession(event)`.
- **`isDemoMode() && !locals.user`** aparece **16** veces, con nombres distintos (`isIllustrative`, `isAdminPreviewAvailable`…). → Un `isIllustrativeRequest(locals)`.
- **`routes/(app)/+page.server.ts`:** el objeto Home vacío está copiado 3 veces. → Constante `EMPTY_HOME`.

---

## 4. Player (`lib/player/`)

- `PlaybackController` declara 12 métodos abstractos. `AnonymousPlaybackController` y `PreviewPlaybackController` implementan casi todos como no-op, lo que viola Liskov: la UI llama a `next()` y no pasa nada. → Separar la capacidad de cola (`QueueControls`) de la de audio, o exponer `supportsQueue`.
- El bloque "reset audio" (`pause`, `removeAttribute('src')`, `load`, `listens.begin(null)`) está repetido en `prepareEntries`, `playTrack` y `dispose`. → `resetAudio()`.
- `Number(previewDurationSeconds)` sobra: `parseTrackStream` ya garantiza un número.
- `PlaybackSession.mount(isIllustrative = false, fallbackVolume = 1, isAuthenticated = true)` usa tres parámetros posicionales opcionales (las reglas piden un objeto de opciones). Además mezcla creación del controlador, persistencia de volumen en localStorage y listeners de visibilidad. `normalizeVolume` duplica el clamp de `setVolume`.
- `RemotePlaybackController.applySnapshot(snapshot, restore, restart, operation)` recibe dos booleanos posicionales y ocupa unas 100 líneas. El comando `Checkpoint` se construye 4 veces. → `sendCheckpoint(isPlaying)`.
- `RemoteQueue` recibe tres callbacks posicionales más un objeto de opciones. → Todo en un objeto.
- La cookie y las claves de storage usan formatos distintos: `musify_sidebar`, `musify-demo-session`, `musify:playback-…:v1`.

---

## 5. CSS

- **Reglas repetidas en casi todos los componentes:**
  - Anillo de foco `outline: var(--musify-focus-ring-width) solid …; outline-offset: …`: **35** veces. → Una regla global `:where([data-app-shell]) :focus-visible` y overrides solo donde cambie.
  - `font-family: var(--musify-font-family-dm-sans), sans-serif`: **22** veces, aunque `global.css` ya hace `font-family: inherit` en controles y `AppShell` la fija. → Quitarlas.
  - Estado deshabilitado `opacity: 0.6; cursor: not-allowed` 8 veces, pero `Dropdown` usa `0.4`. Es incoherente. → Token `--musify-disabled-opacity`.
  - Estilo de etiqueta (`font-size-label`, `weight-medium`, `line-height-heading-small`) en `TextField`, `CoverField`, `Button` y `Avatar`. → Token de tipografía compuesto o una clase.
  - `text-overflow: ellipsis` (+ `overflow` + `white-space`) 35 veces. → Utilidad `.musify-truncate`.
  - `.sr-only` local en `UploadSongRow` duplica `.musify-visually-hidden` global.
- **`Button.svelte`:**
  - La variante `size="small"` no tiene CSS (se usa en `LoadError`) y `size="medium"` solo cambia el radio con secondary. → Eliminar o definir.
  - Cada tamaño repite `min-height: var(--musify-button-min-height, …)`. → Definir una variable privada por tamaño y una sola regla.
  - `transition-duration` sin `transition-property` anima _todo_.
- **`IconButton.svelte`:**
  - `::before { content: none }` es redundante fuera del container query.
  - Paddings mágicos `9px/7px` y `13px/11px`.
  - `:not([data-variant='play']):not([data-variant='playlist-play'])` está repetido.
  - Los `button[data-variant='notification']` tienen transición y luego se anulan.
- **`Dropdown.svelte`:**
  - `.dropdown[data-variant='music'] .option.selected` y su `:hover` repiten el mismo fondo que `.option.selected`. Sobran dos reglas.
  - `is-open` e `inline-trigger` se aplican a la vez al root y al trigger. → Usar `.dropdown.is-open .trigger`.
  - La transición del chevron va en duro (`160ms cubic-bezier(...)`) en lugar de tokens de motion.
  - `isOpen = $derived(selectMenuOpen)` es un alias inútil.
  - `in:menuTransition out:menuTransition` → `transition:menuTransition`.
- **`AlertModal.svelte`:** dos bloques `.icon {}` consecutivos.
- **`EmptyCover.svelte`:** el icono de canción va en un `{#if}` aparte en vez de en el mapa `icons`. `35.7142857%` es mágico y el color se repite.
- **`CoverImage.svelte`:** el `$effect` con `src;` como truco para forzar dependencia es confuso. → `{#key src}` o resetear `hasFailed` derivando de `src`. Además, dos sitios hacen `{#if coverSrc}<CoverImage/>{:else}<EmptyCover/>{/if}` cuando `CoverImage` ya lo gestiona.
- **`SearchField.svelte`:** las props `style` e `inputStyle` reciben strings de CSS en línea. El mismo string idéntico se pasa en 3 sitios (`CollectionDetail`, `PlaylistView`, `liked/+page`). → Variante `size="small"`. `EmptyState` hace lo mismo con `style=` en `Button`.
- **Breakpoints:** `1024px` y `1025px` (40 + 13 usos) y `600px` (9) son coherentes, pero hay valores sueltos sin justificar: 767, 800, 900, 1100 y 1440. Como los container queries no aceptan variables, conviene documentar la escala en `component-tokens.css` y revisar los sueltos.
- Hay unos **447** valores `NNpx` literales en componentes. Muchos son tamaños de Figma razonables, pero conviene promover a tokens los que se repiten (32px del botón cerrar, 22/14px del chip, 120px de la portada, 44px y 24px del switch…).
- **Tokens:** `--musify-font-weight-*` vive en `component-tokens.css` y no en `tokens.css`. La línea `skeleton.css` usa 8 `!important`; está justificado, pero conviene documentar por qué.

---

## 6. TypeScript y legibilidad (P3)

- **Imports inconsistentes:** 147 llevan `.ts` y 517 no. `#lib/api/schema` frente a `#lib/api/schema` (10 contra 5). El orden de imports está mezclado (`#lib` antes de `svelte` en `+layout.svelte` o `AlbumCard`). Hay renombrados confusos: `requireMusicText as requireText`.
- **Exports innecesarios** (solo se usan dentro de su archivo): `fileExtension`, `isNotification`, `validateUserId`, `readAdminCollectionId`, `SESSION_TTL`, `loadAdminAlbumPage` y las cinco `pageAdmin*Fixture`, más una veintena de tipos.
- Violaciones de AGENTS.md:
  - Ternario anidado en `utils/menu-transition.ts`.
  - Tuplas en `data/device-name.ts` y `server/discovery-layout-fixture.ts`.
  - Booleanos posicionales: `setFollowing(api, viewer, user, following)`, `loadOwnedPlaylists(api, userId, onlyPublic = false)`, `mount(...)`, `applySnapshot(...)`.
  - Números sin nombre: 50/256/200 en la validación de playlist, álbum y canción; `pageSize: 100` y `pageSize: 3`; `3600`; `31536000`; el umbral de 3 px en `RangeSlider`.
  - Unidades ausentes en nombres: `SESSION_TTL`, `CHUNK_SIZE`.
- **Validación inconsistente:** algunos parsers usan narrowing con `in` y otros `as Record<string, unknown>` o `as Partial<…>`. Hay 34 casts `as X`. `isManagedTrack` copia el objeto (`{ ...value }`) solo para tiparlo. `album?.id` con optional chaining en parámetros que ya son no-opcionales.
- **Reactividad innecesaria:** `SvelteSet` y `SvelteURL` en `utils/infinite-pages.svelte.ts` y `SvelteURLSearchParams` en `search/+page.svelte` se usan para variables locales no reactivas (seguramente para contentar a una regla de lint). → `Set`, `URL` o `URLSearchParams` normales, con la regla configurada.
- `InfinitePages.retry()` pone `hasError = false`, y `loadMore()` lo vuelve a hacer.
- `createReachedTopScrollHandler` no cancela su `requestAnimationFrame` pendiente.
- `toAlbumCard` acepta `trackCount` como `number | string` con cuatro comprobaciones encadenadas. El patrón "count string o number" se repite en `profile.ts`, `playlists.ts` y `toCount`. → `parseCount()`.
- `data/admin.ts`:
  - `AdminSongFilters.genre: string` con `''` como centinela, mientras el servidor usa `null` y convierte con `?? ''`.
  - `contributors` guarda datos derivados (owner + nombres de coautores) junto a `coAuthors`.
  - `isExplicit: false` siempre, pero se muestra.
- `describeProcessingStatus` y `searchAdminUserOptions` no declaran el tipo de retorno.
- `server/discovery-layout-fixture.ts` `createAlbumsLayoutFixture()` solo devuelve `[]`. Los fixtures de música usan géneros que no existen en `GENRES` ('Dream pop', 'Latin urban').

---

## 7. Código o activos sin uso

- `lib/index.ts` (scaffold) y el alias `#lib` roto (ver 1.2).
- `lib/assets/icons/*.svg` (28 archivos) y `lib/assets/brand/symbol-*.svg` no se importan en ningún sitio. Según su README son referencias de diseño. → Moverlos a `docs/design-references/` para que no parezcan activos de la app.
- Imports muertos en `lib/data/home.ts`.
- Props siempre constantes en `TopBar` (`searchPending`, `profilePending`, `pendingActions`) y `PlayerBar` (`pendingActions`).
- `coverPreview` (`ObjectUrlPreview`) en las páginas de admin de songs, playlists y albums: muestran la portada elegida, pero ese cambio no se envía. Si el backend sigue sin soportarlo, quitar el selector o dejarlo inactivo.

---

## 8. Componentes que conviene extraer o unificar

| Hoy                                                                                                                                    | Propuesta                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Menú contextual en `AlbumCard` + `MusicContextMenu` + posicionamiento en `PlaylistPicker`                                              | `ContextMenuSurface` (posición, submenú, dismissal)                                   |
| `EditDialog`, `AlertModal`, `PlaylistEditor` (dialog nativo)                                                                           | Un `ModalFrame` sobre `<dialog>`                                                      |
| `SongTable`, `ManagedSongTable`, `AlbumSongTable`, `AdminDataTable`, `AlbumTrackSelection` (≈1200 líneas, comparten `data-tables.css`) | Revisar si una `SongTable` configurable por columnas cubre al menos las tres primeras |
| Arrays de navegación en `+layout.svelte`                                                                                               | `lib/layout/navigation.ts`                                                            |
| Paginación manual en `search/+page.svelte`                                                                                             | `InfinitePages`                                                                       |
| Estado de borrado y edición en las 3 páginas admin                                                                                     | `AdminDeletion<T>` / `AdminEditor<T>`                                                 |
| Boilerplate de endpoints                                                                                                               | `lib/server/endpoint.ts`                                                              |
| Reserva de portada ×3                                                                                                                  | `lib/server/cover-upload.ts`                                                          |

---

## Orden sugerido

1. P1 rápidos: 1.1 foco del Dropdown, 1.2 alias, 1.3 lint de no usados, 1.4 `:global` sin scope, 1.8 idioma y 1.10 docs.
2. `lib/server/endpoint.ts` y los validadores compartidos (2.1, 2.2). Es mecánico y reduce mucho código.
3. Partir `+layout.svelte` (2.7) y unificar los flujos de playlist (2.8).
4. Menú contextual de `AlbumCard` (2.9) y modales (2.10).
5. Limpieza de CSS (sección 5) y TypeScript (sección 6).

---

## Status (phases 1-7)

Written after phase 7. Items marked "spot-checked" were re-verified against the code in phase 7; the others are as reported by their phase.

| Section                           | Status            | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Bugs and risks                 | Done              | Spot-checked: dropdown focus ring, `#lib` alias fixed and `lib/index.ts` removed, `no-unused-vars` enabled, scoped `.remove-icon`, generalized `reroute` with a route test, OIDC refresh failure logged, no Spanish messages left, switch label wired, no never-aborted signals.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2. Duplication (2.1-2.15)         | Mostly done       | Done: `server/endpoint.ts`, `data/ids.ts`, `data/guards.ts`, `coverPath`, `server/cover-upload.ts`, `server/admin-mutations.ts`, `MusicCommands`, playlist flows, `AdminList`/`AdminDeletion`, debounce, shared dialog focus and context-menu helpers. Partial: modals still have two shells plus the native `<dialog>` of `PlaylistEditor` (no single `ModalFrame`); `AlbumCard` shares menu helpers but not one `ContextMenuSurface` component.                                                                                                                                                                                                                                                          |
| 3. Misplaced responsibilities     | Partially done    | Done: layout navigation/sidebar modules, endpoint helpers, IO moved out of most components. Not done: `PlayerBar` still scales icon paths to mimic Figma sizes; `env.ts` still declares identity schemas (validation stays in `config.ts`) - both need a design or contract decision.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 4. Player                         | Mostly done       | Done: `supportsQueue`, `resetAudio()`, options object for `PlaybackSession.mount`, `audio-preferences.ts`. Remaining storage-key naming differences (`musify_sidebar`, `musify-demo-session`, `musify:playback-...`) are intentional: renaming would drop users' stored state.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 5. CSS                            | Partially done    | Done: z-index, disabled-opacity and switch tokens, one `font-family` literal left. Not done: shared focus-ring rule (13 components still repeat it), `.musify-truncate` utility, breakpoint and literal-pixel token promotion - broad visual changes that need a Figma comparison, so they were not made behavior-preserving here.                                                                                                                                                                                                                                                                                                                                                                         |
| 6. TypeScript and readability     | Done (phase 7)    | One import rule (no `.ts`, explicit `.svelte`, `.svelte.ts`, `.css`) with a four-line imports map; import groups ordered and separated; unused exports removed; named types instead of tuples; named limits and page sizes; option objects instead of boolean parameters; `parseCount`; nullable admin filters; return types in `lib/data` and `lib/admin`; cancelable reached-top handler.                                                                                                                                                                                                                                                                                                                |
| 6. (not done in phase 7)          | Intentionally not | `?.` on elements of API arrays (`coauthor?.userId`, `album?.id`) stays: it guards against null items in wire data and removing it would turn a validation error into a `TypeError`. `as Partial<...>` casts in `data/playlists.ts`, `data/upload.ts`, `server/playlists.ts`, `server/session.ts` and `server/upload.ts` stay: their validators read many typed fields and narrowing each would add code, not remove risk. `toCount` in `data/admin.ts` stays: it accepts non-integers (durations, bytes), unlike `parseCount`. Fixture genres in `music-layout-fixture.ts` are display strings of a free-text `string[]` column, not `Genre` values. Return types of `lib/server` functions stay inferred. |
| 7. Dead code and assets           | Done (phase 7)    | Design-reference SVGs moved to `docs/design-references/`; unused `AuthorLink`, two unused types and `createAlbumsLayoutFixture` removed. `coverPreview` in the admin pages was handled in the admin phase.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 8. Components to extract or unify | Partially done    | Done: `lib/server/endpoint.ts`, `lib/server/cover-upload.ts`, `lib/layout/navigation.ts`, `InfinitePages` in search, `AdminDeletion`/`AdminList`; `LoadError` retries by default so callers no longer repeat `invalidateAll`. Not done: one configurable song table. `AlbumSongTable` and `AlbumTrackSelection` repeat the `TrackIdentity` markup but with different dimensions, so a merge would change layout; the other tables differ in columns and row behavior. Recommendation: keep them separate and only extend `TrackIdentity` with a density if the designs converge.                                                                                                                           |
