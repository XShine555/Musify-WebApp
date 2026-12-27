# Playback queue

## Behavior

- The persistent layout creates one `PlaybackSession`. Signed-in playback uses `RemotePlaybackController` for queue commands and `PlaybackController` for audio, volume, mute and listening reports. The demo uses `PreviewPlaybackController`, which shows the chosen song and its queue but sends nothing and plays nothing. Queue decisions belong to the backend; the client has no local queue, shuffle or repeat policy.
- `RemoteQueue` uses the authenticated `/api/playback/queue` and `/api/playback/events` endpoints. It serializes commands, retries a lost response with the same command id, and applies snapshots in version order. Reload restores the queue paused.
- Any authenticated tab of the same user can pause, resume, seek, change repeat or shuffle, and edit the queue of the active audio device. Resuming claims ownership when none is assigned or when the active device is offline (an unknown device list counts as online). Ownership changes pause the previous device through SSE.
- `parseQueueSnapshot` (`data/playback.ts`) checks every queue state that arrives, from an answer or from the event stream. A malformed one is reported as an error and the last good state stays.
- When the song cannot start or its audio fails, the owner saves a paused checkpoint with the last position, so the session stops advancing and other clients stop showing "playing". A failed source is dropped: pressing play requests a new stream and continues from that position. The error stays until playback is requested again.
- Queue entries are matched by occurrence id, including duplicate tracks.
- Albums, mixes, playlists and favorites start as their own context (`playContext`, `playCollection`, `queueCollection`), so the API resolves their songs. The context menu queues whole albums the same way. A search inside a collection and the songs of a profile are sent as a `Selection`. A song from search, Home or a context menu is a `Track` context.
- The queue shows three sections in order: songs added by the user ("Next in queue"), the rest of the context ("Next from: ...") and "Autoplay", the similar songs the API adds when the rest is about to end. A section without songs is not shown. `UpcomingSections.svelte` renders them for the queue panel and the now playing page. "Clear" removes only the songs added by the user.
- Pressing a song of the queue jumps to it and plays it (`selectEntry`). It sounds on the active device, or here when that device is offline. In the queue panel a row can also be dragged to another place with the mouse.
- The queue has no fixed length, so the mobile header counts only the songs added by the user.
- In the context menu of a queue row, "Play next" and "Move to end" move songs the user added. On other rows, "Play next" and "Add to queue" add the song to the user's section and leave the row in place.
- A persisted `positionRevision` separates intentional seeks, restarts and play-state changes from progress-only updates. The owning audio element applies a changed revision, including same-entry resets after a reconnect. Observing tabs show the shared state without playing audio. Volume and mute stay local.
- On a version conflict, explicit pause, resume, seek and settings retry once after a refresh. Queue edits retry only when the control state is unchanged and only progress advanced. Owner checkpoints and ended reports never retry against newer state.
- When the event stream ends with an error status the browser stops reconnecting, so `RemoteQueue` reopens it after 3 seconds, doubling the wait up to 60 seconds until a connection succeeds.
- Periodic checkpoints use the compact API response. The relay closes the SSE connection shortly before its access token expires, so the reconnect passes through a session refresh. The hub sends the current snapshot after each connection.

## Play on other devices

- Each tab has a stable device id in `sessionStorage` (`player/device-identity.ts`), with an in-memory fallback. A duplicated tab shares the id until it is reloaded in a new tab.
- `RemoteQueue` passes the id to `/api/playback/events?deviceId=...` and exposes the list from the `devices` SSE event.
- The BFF validates the id (400 otherwise) and registers the tab with the hub as a `Web` device named from the User-Agent. The 15 second timer also sends `Heartbeat`; a rejected heartbeat or an automatic SignalR reconnect registers again.
- `DevicesChanged` makes the relay fetch the device list and emit a `devices` event. The relay unregisters a device only when the browser aborts the request, never on the token-renewal close, and only if no newer relay of the same device replaced it.
- `transferPlayback(deviceId)` sends `Transfer` for any target, including this tab, and does nothing if the target already owns playback. When a snapshot makes this tab the owner, it restarts at the snapshot position: audio starts if the session is playing, and a paused session stays paused but owned here. Losing ownership pauses local audio.
- `DevicePicker.svelte` is a top-layer popover on the player's device button. It lists this device and the other online devices, closes on Escape and outside click, and returns focus to the button. `PlayerBar` also shows "Playing on {name}" while playback is elsewhere. Both are hidden at the compact breakpoint. The popover follows the `Player/DevicePicker` component in Figma (Design System - Components, More Components), with no shadow. In demo mode it lists three sample devices from `server/demo-catalog.ts`, and `PreviewPlaybackController.transferPlayback` only changes the local selection: no command is sent and no audio starts.

## Anonymous single-track listening

- Anonymous visitors can browse Home, search, public profiles and public playlists. Libraries, uploads and mutations need authentication. Public BFF reads send no bearer token without a session.
- The anonymous controller keeps `currentTrack` separate from the queue, which stays empty: no next, shuffle or repeat, and selecting a song replaces the current one. It never creates a `RemoteQueue`, opens SSE or SignalR, loads favorites, sends checkpoints or reports listening.
- The stream response supplies `previewDurationSeconds`; the player limits its duration, seeking and playback to it. A null limit means the full song. Gateway ticket byte limits apply independently.
- Playback mode follows the user identity: signing in or out disposes the previous player without copying an anonymous song into a server queue.

## Contract and checks

- The queue and stream types come from `src/lib/api/schema.d.ts` like every other contract ([api.md](api.md)). Never edit generated types.
- Playback tests: `npm test -- tests/remote-queue.test.ts tests/remote-playback.test.ts tests/playback.test.ts tests/playback-routes.test.ts tests/library.test.ts`. They simulate SSE; live gateway, broker and autoplay behavior need a deployed check with two authenticated tabs (paused restoration, takeover, queue edits, reconnect after token renewal, transfer, closing a tab, blocked autoplay).
- Deploy the backend and the WebApp together: queue notifications and the compact checkpoint endpoint need both.
- The API chooses the songs of the autoplay section. The rules are in the backend's `playback-queue.md`.
