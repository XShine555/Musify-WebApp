import type { PlaylistSummary } from '#lib/data/playlists';
import type { PlaybackSession } from '#lib/player/session.svelte.ts';
import { addPlaylistTracks } from '#lib/playlists/membership';
import type { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';
import type { CatalogTrack } from '#lib/types/music';
import type { MusicContextMenuAction, MusicContextMenuItem } from '#lib/types/music-interaction';

type TrackItem = Extract<MusicContextMenuItem, { kind: 'track' }>;
type MixItem = Extract<MusicContextMenuItem, { kind: 'mix' }>;
type PlaylistItem = Extract<MusicContextMenuItem, { kind: 'playlist' }>;

type MusicCommandsOptions = {
	playback: PlaybackSession;
	request: typeof fetch;
	signal: AbortSignal;
	removal: PlaylistTrackRemovalFlow;
	isIllustrative: () => boolean;
	isSignedIn: () => boolean;
	playlists: () => readonly PlaylistSummary[];
	refreshPlaylists: () => Promise<void>;
	/** Called when a signed-out visitor picks an action that needs an account. */
	onSignInRequired: () => void;
};

/** Dispatches the commands of the music context menu and the player bar to the playback session. */
export class MusicCommands {
	/** Outcome of the last command, announced through a live region. */
	message = $state('');
	pendingPlaylistId = $state<string | null>(null);

	constructor(private readonly options: MusicCommandsOptions) {}

	get pendingTrackId(): string | null {
		return this.options.removal.pendingTrackId;
	}

	togglePlayback(): void {
		const { controller, snapshot } = this.options.playback;

		if (snapshot?.isPlaying) {
			controller?.pause();
		} else {
			void controller?.resume();
		}
	}

	moveTrack(offset: number): void {
		const { playback, isIllustrative } = this.options;
		const { controller, snapshot } = playback;

		playback.library?.cancelPlaylist();
		if (isIllustrative() && snapshot?.queue.length) {
			const index =
				(snapshot.currentIndex + offset + snapshot.queue.length) % snapshot.queue.length;
			controller?.prepareQueue(snapshot.queue, index);

			return;
		}

		if (offset > 0) {
			void controller?.next();
		} else {
			void controller?.previous();
		}
	}

	seek(seconds: number): void {
		const { controller, snapshot } = this.options.playback;

		if (this.options.isIllustrative() && snapshot) {
			controller?.prepareQueue(snapshot.queue, snapshot.currentIndex, seconds);
		} else {
			controller?.seek(seconds);
		}
	}

	runAction(item: MusicContextMenuItem, action: MusicContextMenuAction): void {
		const { isIllustrative, isSignedIn, onSignInRequired } = this.options;

		if (!isSignedIn() && !isIllustrative() && action !== 'play') {
			onSignInRequired();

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
		}
	}

	async removeTrackFromPlaylist(playlistId: string, track: CatalogTrack): Promise<void> {
		const outcome = await this.options.removal.remove({ playlistId, trackId: track.id });

		if (outcome === 'removed') {
			this.message = `${track.title} was removed from the playlist.`;
		} else if (outcome === 'failed') {
			this.message = this.options.removal.errorMessage;
		}
	}

	async addTrackToPlaylist(playlistId: string, track: CatalogTrack): Promise<void> {
		const { request, signal, isIllustrative, playlists, refreshPlaylists } = this.options;
		if (isIllustrative() || this.pendingPlaylistId) {
			return;
		}

		const playlistName = playlists().find((playlist) => playlist.id === playlistId)?.name;
		this.pendingPlaylistId = playlistId;
		this.message = '';

		try {
			await addPlaylistTracks({ request, playlistId, trackIds: [track.id], signal });
			this.message = `Added to ${playlistName ?? 'playlist'}.`;
			await refreshPlaylists();
		} catch {
			this.message = 'Could not add the song to the playlist. Try again.';
		} finally {
			this.pendingPlaylistId = null;
		}
	}

	private canPlayTrack(track: CatalogTrack): boolean {
		return !this.options.isIllustrative() && track.playbackAvailable !== false;
	}

	private runTrackAction(item: TrackItem, action: MusicContextMenuAction): void {
		const { playback, isIllustrative } = this.options;
		const { track } = item;

		if (
			item.queueEntryId &&
			!isIllustrative() &&
			this.runQueueEntryAction(item, item.queueEntryId, action)
		) {
			return;
		}

		switch (action) {
			case 'play':
				if (this.canPlayTrack(track)) {
					void playback.controller?.playQueue([track]);
				}

				break;
			case 'play-next':
				if (this.canPlayTrack(track)) {
					playback.controller?.playNext([track]);
				}

				break;
			case 'queue':
				if (this.canPlayTrack(track)) {
					playback.controller?.addToQueue([track]);
				}

				break;
			case 'favorite':
				if (!isIllustrative()) {
					void playback.library?.toggleLike(track.id);
				}

				break;
			case 'remove-from-playlist':
				if (item.playlistId && item.canRemoveFromPlaylist && !isIllustrative()) {
					void this.removeTrackFromPlaylist(item.playlistId, track);
				}

				break;
			case 'share':
			case 'remove-from-queue':
				break;
		}
	}

	/**
	 * Returns whether the action targeted the queue entry itself and was handled. Entries that the
	 * user did not add are queued like any other song instead of being moved.
	 */
	private runQueueEntryAction(
		item: TrackItem,
		entryId: string,
		action: MusicContextMenuAction
	): boolean {
		const { controller, snapshot } = this.options.playback;
		const entries = snapshot?.entryIds ?? [];
		const isManualEntry = item.queueSection === 'Manual';

		switch (action) {
			case 'play':
				void controller?.select(entries.indexOf(entryId));

				return true;
			case 'play-next': {
				if (!isManualEntry) {
					return false;
				}

				const nextEntryId = entries[(snapshot?.currentIndex ?? -1) + 1];
				if (nextEntryId) {
					controller?.moveEntry(entryId, nextEntryId);
				}

				return true;
			}

			case 'queue':
				if (!isManualEntry) {
					return false;
				}

				controller?.moveEntry(entryId, null);

				return true;
			case 'remove-from-queue':
				controller?.removeEntry(entryId);

				return true;
			case 'favorite':
			case 'share':
			case 'remove-from-playlist':
				return false;
		}
	}

	private runMixAction(item: MixItem, action: MusicContextMenuAction): void {
		const { playback, isIllustrative } = this.options;
		if (isIllustrative() || item.tracks.length === 0) {
			return;
		}

		if (action === 'play') {
			playback.library?.cancelPlaylist();
			this.playMix(item);
		} else if (action === 'play-next') {
			void playback.controller?.queueCollection({ type: 'Mix', id: item.id }, 'Next');
		} else if (action === 'queue') {
			void playback.controller?.queueCollection({ type: 'Mix', id: item.id }, 'End');
		}
	}

	private playMix(item: MixItem): void {
		const { controller } = this.options.playback;

		if (controller?.supportsQueue) {
			void controller.playCollection({ type: 'Mix', id: item.id });
		} else {
			void controller?.playQueue(item.tracks);
		}
	}

	private runPlaylistAction(item: PlaylistItem, action: MusicContextMenuAction): void {
		const { isIllustrative } = this.options;

		if (action === 'play-next' || action === 'queue') {
			void this.queuePlaylist(item, action === 'play-next' ? 'next' : 'end');
		} else if (
			action === 'play' &&
			!isIllustrative() &&
			item.trackCount !== null &&
			item.trackCount > 0
		) {
			this.playPlaylist(item);
		}
	}

	private playPlaylist(item: PlaylistItem): void {
		const { controller, library } = this.options.playback;

		if (controller?.supportsQueue) {
			void controller.playCollection({ type: 'Playlist', id: item.id });
		} else {
			void library?.playPlaylist(item.id);
		}
	}

	private async queuePlaylist(item: PlaylistItem, placement: 'next' | 'end'): Promise<void> {
		const { playback, isIllustrative } = this.options;
		if (isIllustrative()) {
			return;
		}

		if (item.trackCount === 0) {
			this.message = `${item.name} has no songs to queue.`;

			return;
		}

		const added = await playback.controller?.queueCollection(
			{ type: 'Playlist', id: item.id },
			placement === 'next' ? 'Next' : 'End'
		);

		if (added) {
			this.message =
				placement === 'next'
					? `Added ${item.name} to play next.`
					: `Added ${item.name} to the queue.`;
		} else {
			this.message = `Could not add ${item.name} to the queue. Try again.`;
		}
	}
}
