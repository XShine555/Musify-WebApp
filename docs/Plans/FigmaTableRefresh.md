# Music and collection table refresh

The web implementation follows the current dark Figma designs rather than the original white reference images. Existing API services, authentication and player state remain in place.

## Design sources

| Area                     | Figma source           |
| ------------------------ | ---------------------- |
| Music and inline editing | `282:7186`, `283:8087` |
| Upload batch editor      | `281:6050`             |
| Explore genre tags       | `44:2339`              |
| Album song hover         | `191:6577`             |
| Playlist detail          | `284:13636`            |
| Favorites detail         | `284:14607`            |

Baselines are saved under `.figwright/snapshots/`. Motion inventories returned complete coverage without animated nodes. The existing shell, DM Sans, brand artwork and semantic theme tokens are reused. Iconify Ant Design icons are imported as local data and render without network icon requests.

The repeated song rows are 72 px tall with a bottom separator, including the final row. Album picker rows retain their own inspected 68 px height. Selection and hover cover the full row without an inset or rounded highlight. Checkboxes retain square 18 px geometry. Table inputs are borderless, searches have a leading magnifier and selects have a trailing chevron.

The six genre color pairs and processed-status background are unbound solid fills in the dark design, so they are recorded as additional semantic CSS variables. The light theme uses existing theme surfaces and derived readable tag colors; an equivalent new light Figma frame was not supplied.

## Functional boundaries

- Music opens the title editor inside the row. Status and duration remain read-only. Saving existing-track metadata and author editing stay inactive because the API has no corresponding operation. No upload-create endpoint is reused for updates.
- Upload edits local titles, covers and genres before the existing upload flow. Genre incompatibilities are respected. Local titles preserve spaces while typing and are trimmed at submission. An uncertain creation confirmation locks the draft against editing and re-submission, preventing duplicate creation.
- Illustrative upload mode includes a small synthetic genre catalog for inspection and cannot submit files. No test files or illustrative IDs are sent to the real API.
- Explore shows the 30 designed tags. Only genres returned as populated by the API receive active search links. Unsupported or unpopulated categories remain labels.
- Favorites omits collaborators, cover editing and the overflow menu. Playlist detail retains its existing edit/delete operations through the vertical overflow menu. The add-songs button is absent.
- Album and added-date collection cells remain blank because the available collection API does not provide that information. The unavailable genre/date filters and unimplemented detail/statistics/collaborator sections remain inactive.

## Verification

The running application on port 3000 serves the updated table modules. Visual and interaction checks used the same source through the existing development-only preview on port 5184, without changing the authenticated server or weakening authentication. Browser checks covered the desktop frame, a narrower desktop viewport, inline editing, draft title/cover/genre changes, incompatible genres, selection, status filters, favorites search, playlist actions, 30 Explore tags and album row actions.

- Svelte diagnostics: no errors or warnings.
- Production and test-mode builds compile successfully.
- Unit suite: 96 of 99 tests pass, including all upload tests and the strengthened uncertain-confirmation regression.
- Three existing unit failures remain in artwork mix-kind fixtures, discovery-result fixtures and the playlist-update request expectation. Their implementation files were not changed by this refresh.
- The compiled smoke suite stops at `Scripts/Smoke.mjs:334`, where the existing playlist test expects a null picture-intent field that the current metadata request omits.
- All files changed by this refresh pass Prettier. Whole-project lint also reports the existing formatting issue in `PlaylistDeletionConfirmation.svelte`.

Real API, object-storage and Zitadel interactions were not revalidated by these visual checks.
