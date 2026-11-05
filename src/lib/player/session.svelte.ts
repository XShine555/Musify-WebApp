import { PlaybackController, type PlaybackState } from '#lib/player/controller';
import { LibraryController, type LibraryState } from '#lib/player/library';

export const PLAYBACK_CONTEXT = Symbol('playback');

export class PlaybackSession {
	snapshot = $state<PlaybackState | null>(null);
	controller: PlaybackController | null = null;
	isQueueOpen = $state(false);
	library: LibraryController | null = null;
	librarySnapshot = $state<LibraryState | null>(null);

	mount(isIllustrative = false): () => void {
		const controller = new PlaybackController(new Audio(), fetch);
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

		if (!isIllustrative) {
			void library.refreshFavorites();
		}

		this.controller = controller;
		const unsubscribe = controller.subscribe((snapshot) => {
			this.snapshot = snapshot;
		});
		const flushListening = () => {
			void controller.flushListening();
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
