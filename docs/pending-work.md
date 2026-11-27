# Pending work

The backlog of capabilities that are blocked or unverified. Remove an entry when its condition is met. Passing mock checks never closes a real-service entry.

## Backend limitations

| Capability                         | Current behavior                                                                                                                      | Delivery condition                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Edit an existing song              | Saves title, JPEG/PNG cover and genres through the owner-authorized API                                                               | Verify an authenticated update against the deployed services                                                 |
| Favorites album and Added columns  | Blank: the response has no album association or favorite-added time                                                                   | Supported response fields; never substitute the track creation time                                          |
| Playlist album and Added columns   | Blank: the track collection response lacks them                                                                                       | Supported playlist membership metadata                                                                       |
| Home featured playlist and ranking | Development illustration only, inactive; omitted in production                                                                        | An authoritative source; never pick an arbitrary playlist                                                    |
| Owner label on a public playlist   | Omitted: the DTO has no owner                                                                                                         | An owner field or lookup; never show the current user as owner                                               |
| Global playlist search             | The mixed search playlist collection stays empty: no global playlist endpoint                                                         | A global playlist GET or search endpoint                                                                     |
| Search ranking and metadata        | The first returned song fills the top-result slot without a ranking guarantee; user role, follower counts and album artist stay blank | Supported relevance and metadata fields                                                                      |
| Explore genres                     | Source-only genres missing from the backend enum stay inactive in preview                                                             | A mapping the backend supports                                                                               |
| Administration area                | Read-only: lists, overview, activity and storage come from the admin API for administrators; edit and delete do not save yet          | Wiring the edit dialogs to `PUT /admin/*` and deletion to `POST /admin/*/deletion` (with their Figma states) |
| Admin edits, deletion, storage     | Dialogs take input but Save, delete and the "+" pickers stay inactive; storage figures are fixture numbers                            | The same contracts plus a storage usage endpoint                                                             |

## Design gaps

| Capability                                                    | What exists                                                                                             | Next action                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Add songs to a playlist                                       | Backend handler and contract exist; no addition design was inspected                                    | Inspect the designed flow, keep the own-track restriction   |
| Music deletion                                                | Backend handler and an inactive Delete button                                                           | Inspect or approve the confirmation and pending interaction |
| Music expanded filter and Upload genre picker                 | Native controls                                                                                         | Inspect the expanded variants before custom styling         |
| Loading, empty, error and retry screens                       | Native diagnostics and inactive controls                                                                | Report each missing state; do not invent replacements       |
| Album detail, editing, deletion and existing-album membership | Backend operations exist; only new-album creation is designed                                           | Inspect the flow                                            |
| Search category screens (Albums, Playlists, Users)            | Tabs stay inactive                                                                                      | Inspect the screens                                         |
| Album creation form                                           | Requires a JPEG/PNG cover (backend rule) although the design only shows Add cover; release year is null | Confirm with design                                         |
| Partial or uncertain album creation                           | Never retries; reports the known album id and failed additions and locks creation                       | A designed existing-album flow for reconciliation           |
| Mobile and other responsive layouts                           | 390 px views exist for the main screens                                                                 | Compare captures with the Figma frames                      |
| Administration More menu (mobile)                             | The admin bottom bar shows More inactive; its old menu frame was removed                                | Design for reaching Albums, Users and Activity log          |
| Admin deletion confirmation                                   | Delete buttons are inactive                                                                             | Inspect or approve the confirmation design                  |
| Remaining motion audit                                        | Checked on Music desktop and Home tablet                                                                | Audit the other roots                                       |

## Real-service verification

| Area                        | Pending                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Zitadel                     | Real login, registration delegation, refresh and logout with the existing client                              |
| API and permissions         | Real catalog, favorites, library and playlist operations                                                      |
| Audio gateway               | Real AAC delivery, seeking, ticket expiry and listening progress                                              |
| Storage and processing      | Signed PUTs, CORS, signature headers, expiry, quotas and asynchronous processing                              |
| Safe retries                | Reconciliation of uncertain upload and playlist results; automatic retries stay disabled                      |
| Remote playback and devices | Two real browsers against the deployed API, SignalR and RabbitMQ (see [playback-queue.md](playback-queue.md)) |
| Final delivery              | Real-service browser coverage and the remaining accessibility variants                                        |

## Known issues

- A newer shared database can be ahead of an older backend image (removed columns such as `Mixes.Subtitle` and `Tracks.DownloadRequested` broke authenticated Home). Run a backend that matches the database migrations.
- The compatible backend used in connected development still depends on ImageSharp 2.1.13. Connected-development images downgrade the NU1902/NU1903 audit errors to warnings. The vulnerabilities must be fixed before production use.
