import type { AlbumSummary } from '#lib/data/albums';
import type { Playlist } from '#lib/data/playlists';
import type { QueueContext } from '#lib/player/remote-queue';
import type { PlaybackSession } from '#lib/player/session.svelte.ts';
import { addPlaylistAlbum, addPlaylistTracks } from '#lib/playlists/membership';
import type { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
import type { CatalogTrack } from '#lib/types/music';
import type { MusicMenuAction, MusicMenuItem } from '#lib/types/music-interaction';

type TrackItem = Extract<MusicMenuItem, { kind: 'track' }>;
type MixItem = Extract<MusicMenuItem, { kind: 'mix' }>;
type PlaylistItem = Extract<MusicMenuItem, { kind: 'playlist' }>;

type MusicCommandsOptions = {
	playback: PlaybackSession;
	request: typeof fetch;
	signal: AbortSignal;
	removal: PlaylistTrackRemovalFlow;
	isSignedIn: () => boolean;
	playlists: () => readonly Playlist[];
	refreshPlaylists: () => Promise<void>;
	/** Called when a signed-out visitor picks an action that needs an account. */
	onSignInRequired: () => void;
};

/** Runs the actions of the music context menu. */
export class MusicCommands {
	/** Outcome of the last command, announced through a live region. */
	message = $state('');
	pendingPlaylistId = $state<string | null>(null);

	constructor(private readonly options: MusicCommandsOptions) {}

	get pendingTrackId(): string | null {
		return this.options.removal.pendingTrackId;
	}

	runAction(item: MusicMenuItem, action: MusicMenuAction): void {
		if (!this.options.isSignedIn() && action !== 'play') {
			this.options.onSignInRequired();

			return;
		}

		switch (item.kind) {
			case 'track':
				this.runTrackAction(item, action);
				break;
			case 'mix':
				this.runMixAction(item, action);
				break;
			case 'playlist':
				this.runPlaylistAction(item, action);
				break;
			case 'album':
				this.runAlbumAction(item.album, action);
				break;
		}
	}

	addTrackToPlaylist(playlistId: string, track: CatalogTrack): Promise<void> {
		const { request, signal } = this.options;

		return this.addToPlaylist(playlistId, track.title, () =>
			addPlaylistTracks({ request, playlistId, trackIds: [track.id], signal })
		);
	}

	addAlbumToPlaylist(playlistId: string, album: AlbumSummary): Promise<void> {
		const { request, signal } = this.options;

		return this.addToPlaylist(playlistId, album.title, () =>
			addPlaylistAlbum({ request, playlistId, albumId: album.id, signal })
		);
	}

	/** Offers the link of a public playlist to other apps, or copies it where that is not possible. */
	async sharePlaylist(playlist: { id: string; name: string }, url: string): Promise<void> {
		try {
			if (typeof navigator.share === 'function') {
				await navigator.share({ title: playlist.name, url });
			} else {
				await navigator.clipboard.writeText(url);
				this.message = `Copied the link of ${playlist.name}.`;
			}
		} catch (failure) {
			// Closing the share panel is not a failure.
			if (!(failure instanceof DOMException && failure.name === 'AbortError')) {
				this.message = `Could not share ${playlist.name}.`;
			}
		}
	}

	private async addToPlaylist(
		playlistId: string,
		title: string,
		add: () => Promise<void>
	): Promise<void> {
		if (this.pendingPlaylistId) {
			return;
		}

		const { playlists, refreshPlaylists } = this.options;
		const playlistName = playlists().find((playlist) => playlist.id === playlistId)?.name;

		this.pendingPlaylistId = playlistId;
		this.message = '';

		try {
			await add();
			this.message = `Added ${title} to ${playlistName ?? 'the playlist'}.`;
			await refreshPlaylists();
		} catch {
			this.message = `Could not add ${title} to the playlist. Try again.`;
		} finally {
			this.pendingPlaylistId = null;
		}
	}

	private runTrackAction(item: TrackItem, action: MusicMenuAction): void {
		const { playback } = this.options;
		const { track } = item;
		const canPlay = track.playbackAvailable !== false;

		if (this.runQueueEntryAction(item, action)) {
			return;
		}

		switch (action) {
			case 'play':
				if (canPlay) {
					void playback.controller?.playQueue([track]);
				}

				break;
			case 'play-next':
				if (canPlay) {
					playback.controller?.playNext([track]);
				}

				break;
			case 'queue':
				if (canPlay) {
					playback.controller?.addToQueue([track]);
				}

				break;
			case 'favorite':
				void playback.library?.toggleLike(track.id);
				break;
			case 'remove-from-playlist':
				if (item.playlist?.canRemove) {
					void this.removeTrackFromPlaylist(item.playlist.id, track);
				}

				break;
			case 'remove-from-queue':
				break;
		}
	}

	private async removeTrackFromPlaylist(playlistId: string, track: CatalogTrack): Promise<void> {
		const outcome = await this.options.removal.remove({ playlistId, trackId: track.id });

		if (outcome === 'removed') {
			this.message = `${track.title} was removed from the playlist.`;
		} else if (outcome === 'failed') {
			this.message = this.options.removal.errorMessage;
		}
	}

	/**
	 * Returns whether the action targeted the queue entry itself and was handled. Entries that the
	 * user did not add are queued like any other song instead of being moved.
	 */
	private runQueueEntryAction({ queueEntry }: TrackItem, action: MusicMenuAction): boolean {
		if (!queueEntry) {
			return false;
		}

		const { controller, snapshot } = this.options.playback;
		const entries = snapshot?.entryIds ?? [];
		const isManualEntry = queueEntry.section === 'Manual';

		switch (action) {
			case 'play':
				void controller?.select(entries.indexOf(queueEntry.id));

				return true;
			case 'play-next': {
				if (!isManualEntry) {
					return false;
				}

				const nextEntryId = entries[(snapshot?.currentIndex ?? -1) + 1];
				if (nextEntryId) {
					controller?.moveEntry(queueEntry.id, nextEntryId);
				}

				return true;
			}

			case 'queue':
				if (!isManualEntry) {
					return false;
				}

				controller?.moveEntry(queueEntry.id, null);

				return true;
			case 'remove-from-queue':
				controller?.removeEntry(queueEntry.id);

				return true;
			case 'favorite':
			case 'remove-from-playlist':
				return false;
		}
	}

	private runMixAction(item: MixItem, action: MusicMenuAction): void {
		const { controller, library } = this.options.playback;

		if (item.tracks.length === 0) {
			return;
		}

		if (action !== 'play') {
			void this.queueCollection({ type: 'Mix', id: item.id }, item.name, action);

			return;
		}

		library?.cancelPlaylist();

		if (controller?.supportsQueue) {
			void controller.playCollection({ type: 'Mix', id: item.id });
		} else {
			void controller?.playQueue(item.tracks);
		}
	}

	private runPlaylistAction(item: PlaylistItem, action: MusicMenuAction): void {
		if (item.trackCount === 0) {
			this.message = `${item.name} has no songs to play.`;

			return;
		}

		if (action !== 'play') {
			void this.queueCollection({ type: 'Playlist', id: item.id }, item.name, action);
		} else {
			this.options.playback.playPlaylist(item.id);
		}
	}

	private runAlbumAction(album: AlbumSummary, action: MusicMenuAction): void {
		if (album.trackCount === 0) {
			this.message = `${album.title} has no songs to play.`;

			return;
		}

		void this.queueCollection({ type: 'Album', id: album.id }, album.title, action);
	}

	private async queueCollection(
		context: QueueContext,
		name: string,
		action: MusicMenuAction
	): Promise<void> {
		if (action !== 'play-next' && action !== 'queue') {
			return;
		}

		const isNext = action === 'play-next';
		const isAdded = await this.options.playback.controller?.queueCollection(
			context,
			isNext ? 'Next' : 'End'
		);

		if (!isAdded) {
			this.message = `Could not add ${name} to the queue. Try again.`;
		} else {
			this.message = isNext ? `Added ${name} to play next.` : `Added ${name} to the queue.`;
		}
	}
}
