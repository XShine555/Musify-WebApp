# Playback queue status

## Current production behavior

The persistent application layout creates one `PlaybackSession` in the browser. Signed-in playback uses `RemotePlaybackController` for queue commands and `PlaybackController` for audio, volume, mute, and listening reports. The illustrative preview uses `PreviewPlaybackController`, which displays fixture state without sending queue commands or starting audio. Local queue insertion, navigation, shuffle and repeat policies have been removed; production queue decisions belong to the backend. Navigation within the application keeps the session alive.

`RemoteQueue` uses the authenticated `/api/playback/queue` and `/api/playback/events` endpoints. It serializes commands, retries a lost response with the same command ID, and applies snapshots in version order. Reload restores the queue paused. Pause, resume, seek, repeat/shuffle and queue edits control the active audio device from any authenticated tab of the same user. Resuming claims ownership only when none is assigned. The existing device button explicitly plays on this device; ownership changes pause the previous device through SSE. Queue entries are matched by occurrence ID, including duplicate tracks. Clear is connected, and the existing queue context menu selects, moves next/to end and removes the exact occurrence.

Periodic checkpoints use the compact API response. The relay closes the SSE connection shortly before its access token expires so the reconnect passes through session refresh. The hub sends the current snapshot after each connection.

A persisted `positionRevision` distinguishes intentional seek/restart and play-state transitions from progress-only updates. SSE applies these changes to the owning audio element, including same-entry resets after reconnect. Observing tabs show the shared play/pause state without starting local audio. Volume and mute stay local.

On a version conflict, explicit pause/resume, seek and settings retry once after refreshing. Queue edits retry only when the control state is unchanged and only progress advanced. Owner checkpoints and ended reports never retry against newer state.

## Deployment verification

Verify the integration with two authenticated tabs against the deployed API. Check paused restoration, takeover, queue edits, reconnect after token renewal, and preservation of the current audio stream when an unchanged entry receives a newer snapshot.

The BFF keeps the backend token on the server and forwards snapshots over same-origin SSE. Apply backend migration `20261110011406_AddPlayBackPositionRevision` first, then deploy the backend and WebApp versions together so queue notifications and the compact checkpoint endpoint are available.

## Generated playback API contract

Run `npm run gen:playback-api` with an updated API at `API_BASE_URL` to regenerate `src/lib/api/playback-schema.d.ts`. The script filters the OpenAPI document to playback paths and referenced schemas because the broader checked-in API snapshot has unrelated drift. Do not edit generated types manually.

Run `npm run check`, `npm run build`, and `npm test -- tests/RemoteQueue.test.ts tests/PlayBack.test.ts tests/library.test.ts` for the native audio lifecycle, display-only preview, and server-managed queue client. Radio recommendations and automatic continuation remain deferred.

Regression coverage includes independent owner/observer controllers, remote pause/resume without takeover, explicit device transfer, seek, same-entry SSE restart, repeat/shuffle without interrupting the stream, occurrence-based queue edits, stale checkpoint conflicts, and the SignalR-to-SSE relay. These tests simulate SSE delivery; live gateway, broker and browser autoplay behavior still require deployment verification.

Verification for remote controls: both builds and the frontend type check passed; backend playback application tests (36) and PostgreSQL API/reader tests (22) passed. The PostgreSQL tests ran in an isolated Linux SDK container because the Windows Testcontainers runner cannot reach the WSL Docker socket. Frontend tests cover independent audio devices and the SignalR-to-SSE relay; compiled-server smoke checks passed. The repository-wide frontend formatter still reports an existing unrelated issue in PendingWork.md. Real deployed browser/gateway/broker behavior remains a deployment check.

## Anonymous single-track listening

Anonymous visitors can browse Home, Explore, search, public profiles and public playlist details. Personal libraries, uploads and mutations still require authentication. Public BFF reads forward no bearer token when there is no session; upstream visibility and anonymous-stream policy remain authoritative.

The anonymous controller keeps `currentTrack` separate from the queue. Queue entries and entry IDs always remain empty, and there is no next-track advancement, shuffle or repeat. Selecting another song replaces the current one. It never creates a `RemoteQueue`, opens SSE/SignalR, loads favorites, sends checkpoints or reports listening progress. The development layout preview remains illustrative and does not play audio.

The stream response supplies `previewDurationSeconds`; the player limits its duration, seeking and playback to that value. A null limit means the backend permits the full song. Gateway ticket byte restrictions still apply independently. Playback mode follows the authenticated user identity: signing in or out disposes the previous player and clears its state without copying an anonymous song into a server queue. Navigation within the same identity preserves playback.

`npm run gen:playback-api` regenerates playback queue and track-stream contracts together from the API OpenAPI document.
