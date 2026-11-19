# Feature status

What is implemented and what is still pending, by screen.

## Remaining work

See [pending work and delivery gates](pending-work.md) for the current list of missing capabilities, backend limitations, design gaps, and integration checks. Playlist editing and song removal are available; the next independent phase is Music / CreatedSongs. Keep this register updated as capabilities are implemented or blocked.

Song search is available from the top search field: enter a title and press Enter. The `/search` route implements Figma's Search - AllSongs screen, loads more results while scrolling, and plays the loaded results through the persistent player. Moving between Home and Search preserves audio and queue state. At port 5184 without a session, it filters the 24 source sample songs for layout review and never requests sample audio. With configured services and a valid session, it uses real catalog data. All now presents the inspected mixed-results screen; Songs provides the full paginated list. Albums, Playlists and Users category screens remain inactive until their designs are supplied.

The partial Home, private artwork delivery, persistent playback binding, synchronized favorite toggles, and complete personal-playlist playback are implemented. The authenticated BFF endpoints keep OIDC tokens server-side. See [playback ownership and protocol](architecture.md#playback-ownership-and-protocol) for lifecycle responsibilities. Complete navigation, playlist management, unsupported Favorites metadata, missing visual states, and real gateway verification remain pending; the development Home preserves illustrative sections until their real integrations are available.

Align local configuration with the existing Zitadel client and test real login, refresh, and logout; regenerate OpenAPI from the API; complete verified screens and pending actions; add reproducible browser integration tests. Unit tests and the build do not validate OIDC against a real service. Implement only designs present in Figma and report missing designs without creating substitutes. The user-approved exceptions include the basic unstyled authentication page, theme-aware scrollbars with the later Home/queue hiding override, and visible inactive controls for the partial Home.

Favorites is available at `/liked` with existing API collection reads, local search, playback, and removal. Album and Added stay blank until the API supports them. Development previews retain illustrative content; real authentication and gateway verification remain pending.

Library is available at `/library`, including complete personal listings, actual song counts, playlist detail navigation, local song filtering, playback, and creation with optional JPEG/PNG covers. The SideBar lists the user's playlists after Library and Favorites, with cover art when available, and links to `/playlists/[id]`. Try the existing layout preview at `http://127.0.0.1:5184/library`; illustrative data cannot trigger API mutations.

Playlist metadata editing uses the user-authorized creation layout with prefilled values. Song removal uses the existing playlist table control and preserves current audio. Playlist deletion uses the inspected Library confirmation modal and returns to the library after success. These mutations require ownership; illustrative mode cannot save or remove playlists or songs. Adding playlist songs remains inactive because no addition flow was found in the inspected designs. Clearing an existing description is unsupported by the current backend and is explicitly rejected. See [Library architecture](architecture.md#library-and-playlist-management) for responsibility and permission boundaries.

## Discovery continuation

For the client connected to the existing local API/Zitadel stack in Docker, use the `CONNECTED-DEVELOPMENT.md` guide in the Deploy repository. Port 3000 serves the connected client locally, while remote mode authenticates on the synchronized public HTTPS origin. Existing local callbacks remain registered; port 5184 remains the illustrative development preview. The guide includes the script for synchronizing a new tunnel hostname.

Explore is available at `/explore`, owned Albums at `/albums`, new-album creation at `/albums/create`, and public profiles at `/user/[id]`. The existing development preview at port 5184 keeps the complete source layouts. A real session loads API data instead of fixtures. Profile/CreatedSongs navigation and follow/unfollow are connected. New albums require a JPEG/PNG cover and may include completed owned uploads; draft Add/Remove controls prepare the selection before creation. Unknown or partial creation results lock the form to prevent duplicates.

Mixed Search reads supported song, album and user queries and filters public playlists locally across the bounded collection. No real top-result ranking or absent role/count/artist metadata is fabricated. Album detail/edit/delete flows and the other search category screens need designs. See [PendingWork.md](pending-work.md) for the complete remaining work. Run `npm run test:discovery` for compiled-server checks; real API/Zitadel/storage validation remains separate.

Existing songs can be edited from the pencil in Music. The editor updates title, JPEG/PNG cover, and genres through the owner-authorized update endpoint. Cover replacement uses an upload intent and asynchronous image processing. Fixture mode permits local form inspection and disables persistence. Real deployed API/storage verification remains pending.
