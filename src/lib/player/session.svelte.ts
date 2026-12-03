import type { PlaybackController, PlaybackState } from '#lib/player/controller';
import { LibraryController, type LibraryState } from '#lib/player/library';
import { RemotePlaybackController } from '#lib/player/remote-playback-controller';
import { AnonymousPlaybackController } from '#lib/player/anonymous-playback-controller';
import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';

export const PLAYBACK_CONTEXT = Symbol('playback');

type AudioPreferences = { volume: number; isMuted: boolean };

const AUDIO_PREFERENCES_STORAGE_KEY = 'musify:playback-audio-preferences:v1';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeVolume(volume: number): number {
	return Number.isFinite(volume) ? Math.max(0, Math.min(volume, 1)) : 1;
}

function readAudioPreferences(fallbackVolume: number): AudioPreferences {
	const fallbackPreferences = { volume: normalizeVolume(fallbackVolume), isMuted: false };

	try {
		const storedPreferences = window.localStorage.getItem(AUDIO_PREFERENCES_STORAGE_KEY);
		if (!storedPreferences) {
			return fallbackPreferences;
		}

		const parsedPreferences: unknown = JSON.parse(storedPreferences);
		if (!isRecord(parsedPreferences)) {
			return fallbackPreferences;
		}

		return {
			volume:
				typeof parsedPreferences.volume === 'number' && Number.isFinite(parsedPreferences.volume)
					? normalizeVolume(parsedPreferences.volume)
					: fallbackPreferences.volume,
			isMuted:
				typeof parsedPreferences.isMuted === 'boolean'
					? parsedPreferences.isMuted
					: fallbackPreferences.isMuted
		};
	} catch {
		return fallbackPreferences;
	}
}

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

function saveAudioPreferences(preferences: AudioPreferences): void {
	try {
		window.localStorage.setItem(
			AUDIO_PREFERENCES_STORAGE_KEY,
			JSON.stringify({ volume: normalizeVolume(preferences.volume), isMuted: preferences.isMuted })
		);
	} catch {
		// Playback remains available when browser storage is unavailable.
	}
}

export class PlaybackSession {
	/** Everything except the live position, which is published as `positionSeconds`. */
	snapshot = $state.raw<PlaybackState | null>(null);
	positionSeconds = $state(0);
	controller: PlaybackController | null = null;
	isQueueOpen = $state(false);
	library: LibraryController | null = null;
	librarySnapshot = $state.raw<LibraryState | null>(null);

	mount(isIllustrative = false, fallbackVolume = 1, isAuthenticated = true): () => void {
		this.isQueueOpen = false;
		const audio = new Audio();
		const remoteController =
			!isIllustrative && isAuthenticated ? new RemotePlaybackController(audio, fetch) : null;
		const controller =
			remoteController ??
			(isIllustrative
				? new PreviewPlaybackController(audio, fetch)
				: new AnonymousPlaybackController(audio, fetch));
		const initialAudioPreferences = readAudioPreferences(fallbackVolume);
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

		if (!isIllustrative && isAuthenticated) {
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
