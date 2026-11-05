# Playback queue status

## Current production behavior

The persistent application layout creates one `PlaybackSession` in the browser. `PlaybackSession.mount()` constructs the local `PlaybackController`, which owns the HTML audio element, queue selection, play/pause, seeking, volume, mute, repeat/shuffle, and listening reports. Navigation within the application keeps that session alive. Queue state is local to the current tab and is not restored from a server queue after reload.

`RemoteQueue` is a separate, tested client for the authenticated `/api/playback/queue` and `/api/playback/events` endpoints. It serializes commands, retries a lost response with the same command ID, rejects stale snapshots, and receives event snapshots. It currently has no production caller in `PlaybackSession` or the player UI. Its existence and unit tests do not establish remote playback orchestration in the application.

## Remote playback work still pending

Before the server queue is wired into production, the integration needs behavior coverage for:

- Paused restoration after reload and correct local audio position/state.
- Explicit takeover when another device owns active playback.
- Remote context changes for playlists, mixes, favorites, selections, and isolated tracks.
- Version conflicts, reconnects, disposal, and stale responses across the session/controller boundary.
- Queue actions and playback controls staying consistent after server snapshots arrive.

Local controller tests already cover stale response handling and disposal. `RemoteQueue.test.ts` covers the isolated transport client. The removed `RemotePlayBack.test.ts` expected an unexported `PlayBackController` and remote orchestration that production does not currently provide; those expectations are deferred integration acceptance scenarios, not passing product behavior.

The browser never receives backend access tokens. The BFF holds request-specific tokens on the server. Keep authentication, origin validation, user isolation, no-store response headers, and empty `204` behavior at the existing server boundary when integrating the remote queue. The backend and WebApp must deploy compatible queue contracts together. Real API, OIDC, SignalR, and multi-device integration remain a separate verification gate.

## Generated playback API contract

Run `npm run gen:playback-api` with an updated API at `API_BASE_URL` to regenerate `src/lib/api/playback-schema.d.ts`. The script filters the OpenAPI document to playback paths and referenced schemas because the broader checked-in API snapshot has unrelated drift. Do not edit generated types manually.

Run `npm run check`, `npm run build`, and `npm test -- tests/RemoteQueue.test.ts tests/PlayBack.test.ts tests/library.test.ts` for the currently implemented local controller and isolated queue client. Radio recommendations and automatic continuation remain deferred.
