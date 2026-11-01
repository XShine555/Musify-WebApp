# PlayBack queue integration

Production playback uses the server queue. `PlayBackController` retains audio rendering, stream tickets, listening reports, volume and mute. `RemoteQueue` serializes commands, retries a lost response with the identical command ID, rejects stale responses and consumes authenticated SSE snapshots. Illustrative mode keeps its local, nonstreaming behavior.

Playlist and mix actions send their context IDs. Playing favorites sends the Favorites context. Filtered favorites, searches and explicit lists send an ordered Selection; an isolated track sends Track, which stops at its end. Clicking a playlist track retains the full playlist context. Queue order and repeat/shuffle decisions come from the backend.

The public controller snapshot exposes the server `context`. Components can read `PlayBackSession.playingPlaylistId` to identify the playlist context when a current queue entry exists, including while paused and after restoration or SSE updates from another device. It returns null for other contexts or an empty queue. This identifies the playlist that started the queue, independently of the page being viewed. Inserting tracks from another playlist preserves that original context; individual queue entries do not carry their source playlist ID.

Playlist and Favorites page controls show Pause when their context is active and local audio is playing. Clicking Play for the same paused context resumes the current queue and position; a different context starts a new queue. Selecting an unfiltered favorite retains the Favorites context, while filtered favorite selections keep their explicit Selection context.

The existing Clear button removes upcoming server entries. Queue rendering supports repeated track IDs. PlayBack restores paused on reload; Resume explicitly takes over from another device when necessary. Other tabs receive snapshots through `/api/playback/events` only when a different track becomes current. Queue edits and ownership changes are discovered on the next command conflict or reconnect.

The BFF exposes `/api/playback/queue` for reads and commands and `/api/playback/events` for streaming. That server route connects to the authenticated backend SignalR Hub and relays full snapshots over the existing same-origin SSE stream. The player and browser do not handle access tokens or need a SignalR dependency. The backend API and BFF must be deployed together; the BFF-to-API network path must allow WebSocket upgrades. No new environment variables are required.

Commands contain shared metadata and a required `operation` discriminated union. Each operation supplies only its own required fields. Start supplies an explicit Beginning/Track/SourceItem selection and a specific context; Settings supplies explicit Repeat/Shuffle changes. The generated contract requires discriminator fields and rejects unrelated payload combinations. The backend HTTP boundary accepts the older flat request format during migration; new web requests use the specific operation shape.

Run `npm run gen:playback-api` against an updated API (`API_BASE_URL`) to regenerate `Src/lib/api/playback-schema.d.ts`. PlayBack uses a separate generated contract because the existing broader API snapshot has unrelated differences from current backend sources. The script filters the actual OpenAPI document to playback paths and referenced schemas. Do not edit generated types manually.

Run `npm run check`, `npm run build`, and `npm test -- Tests/RemoteQueue.test.ts Tests/RemotePlayBack.test.ts Tests/PlayBack.test.ts Tests/Library.test.ts` to verify this integration. API concurrency and migration integration tests are owned by Backend. Radio recommendations and automatic continuation are deferred.
