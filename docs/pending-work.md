# Pending work

The backlog of capabilities that are blocked or unverified. Remove an entry when its condition is met. Passing mock checks never closes a real-service entry.

## Backend limitations

| Capability                     | Current behavior                                                                                                   | Delivery condition                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Explicit flag of an own song   | The edit dialog shows it read-only. `ChangeTrackRequest` does not carry it, so only an administrator can change it | An explicit field in the owner's track change               |
| Co-authors of a playlist       | An administrator can take them off but not invite new ones                                                         | An admin invitation, or a decision to leave it to the owner |
| Order of the songs of an album | The editor adds new songs at the end; the owner cannot reorder them                                                | An owner operation that sets the whole ordered list         |

## Deployment order

The API has to be deployed, with the `AddFeaturedPlayList` migration applied, before this version of the WebApp. The WebApp needs these additions and reports a failure without them:

- `GET /playlists?name=`, `GET /playlists/featured`, `PATCH /admin/{tracks,playlists,albums}/{id}/image` and `PUT /admin/playlists/{id}/featured`.
- `ownerName` in playlists and albums, `followersCount` in users, `addedAt` in favorites and playlist songs, and `isExplicit` and `isFeatured` in the administration lists.

## Design gaps

These work but no design was inspected for them. Compare them with Figma when it exists:

| Capability                              | What exists                                                                                                           |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Deletion of own songs and albums        | The confirmation of playlists. On compact widths, songs are deleted from their edit dialog                            |
| Album editing                           | The creation form, with the saved album                                                                               |
| Share a playlist                        | The share panel of the system, or a copied link that only a screen reader announces                                   |
| Administration on mobile                | Albums and Users in the bottom bar; the activity log opens from the overview                                          |
| Featured playlist                       | The Figma section without its shuffle button. An administrator chooses it with a switch in the playlist editor        |
| Playlist search and followers of a user | The existing playlist gallery and user cards                                                                          |
| Music filters and Upload genre picker   | Shared dropdowns                                                                                                      |
| Album creation form                     | Requires a JPEG/PNG cover (backend rule) although the design only shows Add cover; release year is not offered        |
| Partial or uncertain album creation     | Never retries; reports the failed additions and locks creation. The album can then be completed with the album editor |
| Mobile and other responsive layouts     | 390 px views exist for the main screens                                                                               |
| Motion                                  | Checked on Music desktop and Home tablet only                                                                         |

## Real-service verification

| Area                        | Pending                                                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Zitadel                     | Real login, refresh and logout with the existing client                                                                                       |
| API and permissions         | Real catalog, favorites, library and playlist operations, song and album edits and deletions, and a playlist with a co-author on two accounts |
| Search                      | Words that match titles, authors and genres, the order of the results, and playlists of other users                                           |
| Administration              | Edits, covers, the explicit flag, the featured playlist and deletions by an administrator account                                             |
| Audio gateway               | Real AAC delivery, seeking, ticket expiry and listening progress                                                                              |
| Storage and processing      | Signed PUTs, CORS, signature headers, expiry, quotas and asynchronous processing                                                              |
| Safe retries                | Reconciliation of uncertain upload and playlist results; automatic retries stay disabled                                                      |
| Remote playback and devices | Two real browsers against the deployed API, SignalR and RabbitMQ (see [playback-queue.md](playback-queue.md))                                 |
| Content Security Policy     | The browser console on the deployed origins of the API, the gateway and the storage                                                           |
| Final delivery              | Real-service browser coverage and the remaining accessibility variants                                                                        |

## Known issues

- A newer shared database can be ahead of an older backend image (removed columns such as `Mixes.Subtitle` and `Tracks.DownloadRequested` broke authenticated Home). Run a backend that matches the database migrations.
