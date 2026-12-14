import { readAudioPreferences, saveAudioPreferences } from '#lib/player/audio-preferences';
import type { PlaybackController, PlaybackState } from '#lib/player/controller';
import { LibraryController, type LibraryState } from '#lib/player/library';
import { RemotePlaybackController } from '#lib/player/remote-playback-controller';
import { AnonymousPlaybackController } from '#lib/player/anonymous-playback-controller';
import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';

export const PLAYBACK_CONTEXT = Symbol('playback');

// Position changes several times per second during playback. Publishing it apart keeps every
// other snapshot reader (queues, track lists, buttons) from re-running on each audio tick.
function differsBeyondPosition(previous: PlaybackState | null, next: PlaybackState): boolean {
	if (previous === null) {
		return true;
	}

	return (Object.keys(next) as (keyof PlaybackState)[]).some(
		(key) => key !== 'positionSeconds' && previous[key] !== next[key]
	);
}

/** `remote` follows the signed-in queue, `anonymous` plays one track, `illustrative` only displays. */
export type PlaybackMode = 'illustrative' | 'anonymous' | 'remote';

export class PlaybackSession {
	/** Everything except the live position, which is published as `positionSeconds`. */
	snapshot = $state.raw<PlaybackState | null>(null);
	positionSeconds = $state(0);
	controller: PlaybackController | null = null;
	isQueueOpen = $state(false);
	library: LibraryController | null = null;
	librarySnapshot = $state.raw<LibraryState | null>(null);

	mount(options: { mode: PlaybackMode; fallbackVolume: number }): () => void {
		const { mode, fallbackVolume } = options;

		this.isQueueOpen = false;
		const audio = new Audio();
		const remoteController = mode === 'remote' ? new RemotePlaybackController(audio, fetch) : null;
		const controller =
			remoteController ??
			(mode === 'illustrative'
				? new PreviewPlaybackController(audio, fetch)
				: new AnonymousPlaybackController(audio, fetch));
		const initialAudioPreferences = readAudioPreferences({ fallbackVolume });
		controller.setVolume(initialAudioPreferences.volume);
		controller.setMuted(initialAudioPreferences.isMuted);
		let lastSavedAudioPreferences = initialAudioPreferences;
		const library = new LibraryController(
			fetch,
			(tracks) => {
				void controller.playQueue(tracks);
			},
			(tracks, placement) => {
				if (placement === 'next') {
					controller.playNext(tracks);
				} else {
					controller.addToQueue(tracks);
				}
			}
		);
		this.library = library;
		const unsubscribeLibrary = library.subscribe((state) => {
			this.librarySnapshot = state;
		});

		if (mode === 'remote') {
			void library.refreshFavorites();
		}

		this.controller = controller;
		const unsubscribe = controller.subscribe((snapshot) => {
			this.positionSeconds = snapshot.positionSeconds;
			if (differsBeyondPosition(this.snapshot, snapshot)) {
				this.snapshot = snapshot;
			}

			if (
				snapshot.volume === lastSavedAudioPreferences.volume &&
				snapshot.isMuted === lastSavedAudioPreferences.isMuted
			) {
				return;
			}

			lastSavedAudioPreferences = { volume: snapshot.volume, isMuted: snapshot.isMuted };
			saveAudioPreferences(lastSavedAudioPreferences);
		});
		const flushListening = () => {
			void controller.flushListening();
			remoteController?.checkpoint();
		};

		const onVisibilityChange = () => {
			if (document.visibilityState === 'hidden') {
				flushListening();
			}
		};

		document.addEventListener('visibilitychange', onVisibilityChange);
		window.addEventListener('pagehide', flushListening);

		return () => {
			unsubscribeLibrary();
			library.dispose();
			this.library = null;
			document.removeEventListener('visibilitychange', onVisibilityChange);
			window.removeEventListener('pagehide', flushListening);
			unsubscribe();
			this.controller = null;
			void controller.dispose();
		};
	}
}
