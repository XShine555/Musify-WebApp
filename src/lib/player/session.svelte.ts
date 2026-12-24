import { AnonymousPlaybackController } from '#lib/player/anonymous-playback-controller';
import { readAudioPreferences, saveAudioPreferences } from '#lib/player/audio-preferences';
import type { PlaybackController, PlaybackState } from '#lib/player/controller.svelte.ts';
import { LibraryController, type LibraryState } from '#lib/player/library.svelte.ts';
import {
	PreviewPlaybackController,
	type DemoPlayback
} from '#lib/player/preview-playback-controller';
import { RemotePlaybackController } from '#lib/player/remote-playback-controller';
import type { QueueContext } from '#lib/player/remote-queue';
import type { CatalogTrack } from '#lib/types/music';
import type { CollectionPlayRequest } from '#lib/types/music-interaction';

export const PLAYBACK_CONTEXT = Symbol('playback');

type SessionOptions = {
	isSignedIn: boolean;
	/** Set only in the development demo. */
	demoPlayback: DemoPlayback | null;
};

/**
 * The player of one visitor: the signed-in queue, a single song for an anonymous one, or the
 * silent demo. The layout owns it and shares it through context.
 */
export class PlaybackSession {
	controller = $state.raw<PlaybackController | null>(null);
	library = $state.raw<LibraryController | null>(null);
	isQueueOpen = $state(false);

	/** The player state, except the live position. Null until the session is mounted. */
	get snapshot(): PlaybackState | null {
		return this.controller?.state ?? null;
	}

	get positionSeconds(): number {
		return this.controller?.positionSeconds ?? 0;
	}

	get librarySnapshot(): LibraryState | null {
		return this.library?.state ?? null;
	}

	get currentTrack(): CatalogTrack | null {
		return this.snapshot?.currentTrack ?? null;
	}

	get isCurrentTrackLiked(): boolean {
		const { currentTrack, librarySnapshot } = this;

		return Boolean(currentTrack && librarySnapshot?.likedTrackIds?.includes(currentTrack.id));
	}

	/** Favorites have to be known, and changed one at a time. */
	get canToggleLike(): boolean {
		return Boolean(this.librarySnapshot?.likedTrackIds) && !this.librarySnapshot?.pendingLikeId;
	}

	mount({ isSignedIn, demoPlayback }: SessionOptions): () => void {
		const controller = createController({ isSignedIn, demoPlayback });
		const preferences = readAudioPreferences({ fallbackVolume: demoPlayback?.volume ?? 1 });
		const library = new LibraryController(fetch, (tracks) => {
			void controller.playQueue(tracks);
		});

		controller.setVolume(preferences.volume);
		controller.setMuted(preferences.isMuted);
		this.isQueueOpen = false;
		this.controller = controller;
		this.library = library;

		if (isSignedIn) {
			void library.refreshFavorites();
		}

		const flushListening = () => {
			void controller.flushListening();

			if (controller instanceof RemotePlaybackController) {
				controller.checkpoint();
			}
		};

		const flushWhenHidden = () => {
			if (document.visibilityState === 'hidden') {
				flushListening();
			}
		};

		document.addEventListener('visibilitychange', flushWhenHidden);
		window.addEventListener('pagehide', flushListening);

		return () => {
			document.removeEventListener('visibilitychange', flushWhenHidden);
			window.removeEventListener('pagehide', flushListening);
			library.dispose();
			void controller.dispose();
			this.library = null;
			this.controller = null;
		};
	}

	togglePlayback(): void {
		if (this.snapshot?.isPlaying) {
			this.controller?.pause();
		} else {
			void this.controller?.resume();
		}
	}

	skipToNext(): void {
		this.library?.cancelPlaylist();
		void this.controller?.next();
	}

	skipToPrevious(): void {
		this.library?.cancelPlaylist();
		void this.controller?.previous();
	}

	toggleShuffle(): void {
		this.controller?.setShuffle(!this.snapshot?.isShuffling);
	}

	toggleRepeat(): void {
		this.controller?.setRepeat(!this.snapshot?.isRepeating);
	}

	toggleCurrentTrackLike(): void {
		if (this.currentTrack) {
			void this.library?.toggleLike(this.currentTrack.id);
		}
	}

	/** Resolves once the position has been applied. */
	async seek(positionSeconds: number): Promise<void> {
		await this.controller?.seek(positionSeconds);
	}

	setVolume(volume: number): void {
		this.controller?.setVolume(volume);
		this.saveAudioPreferences();
	}

	toggleMute(): void {
		this.controller?.setMuted(!this.snapshot?.isMuted);
		this.saveAudioPreferences();
	}

	/**
	 * Plays one of the songs a collection shows. The API continues with the rest of the collection,
	 * unless a search hides some of its songs or it has no identity of its own.
	 */
	playFrom(context: QueueContext | null, request: CollectionPlayRequest): void {
		const { tracks, index, isFiltered } = request;

		this.library?.cancelPlaylist();

		if (isFiltered || context === null) {
			void this.controller?.playQueue(tracks, index);
		} else {
			void this.controller?.playContext(context, tracks, index);
		}
	}

	/** Plays a whole playlist from its first song. */
	playPlaylist(playlistId: string): void {
		if (this.controller?.supportsQueue) {
			void this.controller.playCollection({ type: 'Playlist', id: playlistId });
		} else {
			void this.library?.playPlaylist(playlistId);
		}
	}

	private saveAudioPreferences(): void {
		if (this.snapshot) {
			const { volume, isMuted } = this.snapshot;
			saveAudioPreferences({ volume, isMuted });
		}
	}
}

function createController({ isSignedIn, demoPlayback }: SessionOptions): PlaybackController {
	const audio = new Audio();

	if (demoPlayback) {
		const controller = new PreviewPlaybackController(audio, fetch);

		if (isSignedIn) {
			controller.showSession(demoPlayback);
		}

		return controller;
	}

	return isSignedIn
		? new RemotePlaybackController(audio, fetch)
		: new AnonymousPlaybackController(audio, fetch);
}
