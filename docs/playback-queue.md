# Playback queue status

## Current production behavior

The persistent application layout creates one `PlaybackSession` in the browser. Signed-in playback uses `RemotePlaybackController` for queue commands and `PlaybackController` for audio, volume, mute, and listening reports. The illustrative preview uses `PreviewPlaybackController`, which displays fixture state without sending queue commands or starting audio. Local queue insertion, navigation, shuffle and repeat policies have been removed; production queue decisions belong to the backend. Navigation within the application keeps the session alive.

`RemoteQueue` uses the authenticated `/api/playback/queue` and `/api/playback/events` endpoints. It serializes commands, retries a lost response with the same command ID, and applies snapshots in version order. Reload restores the queue paused. Pause, resume, seek, repeat/shuffle and queue edits control the active audio device from any authenticated tab of the same user. Resuming claims ownership when none is assigned or when the active device is not in the online device list (an unknown list counts as online). Ownership changes pause the previous device through SSE. Queue entries are matched by occurrence ID, including duplicate tracks. Clear is connected, and the existing queue context menu selects, moves next/to end and removes the exact occurrence.

Periodic checkpoints use the compact API response. The relay closes the SSE connection shortly before its access token expires so the reconnect passes through session refresh. The hub sends the current snapshot after each connection.

A persisted `positionRevision` distinguishes intentional seek/restart and play-state transitions from progress-only updates. SSE applies these changes to the owning audio element, including same-entry resets after reconnect. Observing tabs show the shared play/pause state without starting local audio. Volume and mute stay local.

On a version conflict, explicit pause/resume, seek and settings retry once after refreshing. Queue edits retry only when the control state is unchanged and only progress advanced. Owner checkpoints and ended reports never retry against newer state.

## Play on other devices

Each browser tab has a stable device ID in `sessionStorage` (`player/device-identity.ts`), falling back to an in-memory UUID when storage is unavailable. A duplicated tab copies `sessionStorage` and therefore shares the ID until it is reloaded in a new tab. `RemoteQueue` passes the ID to `/api/playback/events?deviceId=...` and exposes the list from the named SSE event `devices` through a callback.

The BFF validates the ID (400 otherwise), then registers the tab with the hub as a `Web` device named from the request User-Agent (`data/device-name.ts`, for example "Chrome - Windows", falling back to "Web browser"). The existing 15 second timer also invokes `Heartbeat`; a rejected heartbeat registers again, and so does an automatic SignalR reconnect. `DevicesChanged` makes the relay fetch `GET /playback/devices` (also served to the browser as `/api/playback/devices`) and write a `devices` event; the list is sent once after registering. The relay unregisters the device only when the browser aborts the request or cancels the stream, never on the token-renewal close, and only if no newer relay of the same device has replaced it (a reload opens the new stream before the old one aborts).

`PlaybackController.transferPlayback(deviceId)` replaces `playOnThisDevice()`. `RemotePlaybackController` sends `Transfer` for any target, including this tab; it does nothing when the target already owns playback. `PlaybackState` carries `devices`, `activeDeviceId` and `thisDeviceId`; anonymous and preview controllers keep empty devices and do nothing. When a snapshot makes this tab the owner, it is treated as a restart at the snapshot position: the queue is prepared there and audio starts when the session is playing, while a paused session stays paused but owned here. Losing ownership pauses local audio. If the browser refuses `audio.play()` on an owner whose session is playing, the controller reports a paused checkpoint so other clients stop showing "playing", and the `playback` error stays until playback is requested again.

`DevicePicker.svelte` is a popover (top layer, so the player bar's clipping cannot hide it) anchored to the monitor button, which is labeled "Connect to a device" and highlighted when playback is on another online device. It shows the current device ("This device" for this tab), the other online devices with a type icon, and "No other devices available" when empty. It closes on Escape and outside click and returns focus to the button. PlayerBar also shows "Playing on {name}" beside the volume controls while playback is elsewhere; both are hidden at the compact breakpoint where the whole device area is hidden. The user approved this popover as a design exception because there is no Figma frame. Illustrative mode disables the control and never sends commands.

## Deployment verification

Verify the integration with two authenticated tabs against the deployed API. Check paused restoration, takeover, queue edits, reconnect after token renewal, and preservation of the current audio stream when an unchanged entry receives a newer snapshot. For devices, check that both tabs appear in each other's picker, that transferring a playing session starts audio on the target at the same position and pauses the source, that a paused session stays paused after transfer, that closing a tab removes it from the list, and that autoplay refusal on the target is reported. None of this has been verified against a live API, broker or two real browsers; only simulated tests exist.

The BFF keeps the backend token on the server and forwards snapshots over same-origin SSE. Apply backend migrations `20261110011406_AddPlayBackPositionRevision` and `20261115193928_AddPlayBackDevices` first, then deploy the backend and WebApp versions together so queue notifications and the compact checkpoint endpoint are available.

## Generated playback API contract

Run `npm run gen:playback-api` with an updated API at `API_BASE_URL` to regenerate `src/lib/api/playback-schema.d.ts`. The script filters the OpenAPI document to playback paths and referenced schemas because the broader checked-in API snapshot has unrelated drift. Do not edit generated types manually.

Run `npm run check`, `npm run build`, and `npm test -- tests/remote-queue.test.ts tests/playback.test.ts tests/library.test.ts` for the native audio lifecycle, display-only preview, and server-managed queue client. Radio recommendations and automatic continuation remain deferred.

Regression coverage includes independent owner/observer controllers, remote pause/resume without takeover, transfer to this and other devices, device registration, heartbeat and unregister-on-abort in the relay, seek, same-entry SSE restart, repeat/shuffle without interrupting the stream, occurrence-based queue edits, stale checkpoint conflicts, and the SignalR-to-SSE relay. These tests simulate SSE delivery; live gateway, broker and browser autoplay behavior still require deployment verification.

Verification for remote controls: both builds and the frontend type check passed; backend playback application tests (36) and PostgreSQL API/reader tests (22) passed. The PostgreSQL tests ran in an isolated Linux SDK container because the Windows Testcontainers runner cannot reach the WSL Docker socket. Frontend tests cover independent audio devices and the SignalR-to-SSE relay; compiled-server smoke checks passed. The repository-wide frontend formatter still reports an existing unrelated issue in PendingWork.md. Real deployed browser/gateway/broker behavior remains a deployment check.

## Anonymous single-track listening

Anonymous visitors can browse Home, Explore, search, public profiles and public playlist details. Personal libraries, uploads and mutations still require authentication. Public BFF reads forward no bearer token when there is no session; upstream visibility and anonymous-stream policy remain authoritative.

The anonymous controller keeps `currentTrack` separate from the queue. Queue entries and entry IDs always remain empty, and there is no next-track advancement, shuffle or repeat. Selecting another song replaces the current one. It never creates a `RemoteQueue`, opens SSE/SignalR, loads favorites, sends checkpoints or reports listening progress. The development layout preview remains illustrative and does not play audio.

The stream response supplies `previewDurationSeconds`; the player limits its duration, seeking and playback to that value. A null limit means the backend permits the full song. Gateway ticket byte restrictions still apply independently. Playback mode follows the authenticated user identity: signing in or out disposes the previous player and clears its state without copying an anonymous song into a server queue. Navigation within the same identity preserves playback.

`npm run gen:playback-api` regenerates playback queue and track-stream contracts together from the API OpenAPI document.
