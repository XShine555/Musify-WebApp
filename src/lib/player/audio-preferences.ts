import { isRecord } from '#lib/data/guards';

type AudioPreferences = { volume: number; isMuted: boolean };

const AUDIO_PREFERENCES_STORAGE_KEY = 'musify:playback-audio-preferences:v1';
const MAX_VOLUME = 1;
const DEFAULT_VOLUME = 1;

/** Keeps a volume within the range audio elements accept. */
export function clampVolume(volume: number): number {
	return Math.max(0, Math.min(volume, MAX_VOLUME));
}

function normalizeVolume(volume: number): number {
	return Number.isFinite(volume) ? clampVolume(volume) : DEFAULT_VOLUME;
}

export function readAudioPreferences(options: { fallbackVolume: number }): AudioPreferences {
	const fallbackPreferences = { volume: normalizeVolume(options.fallbackVolume), isMuted: false };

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

export function saveAudioPreferences(preferences: AudioPreferences): void {
	try {
		window.localStorage.setItem(
			AUDIO_PREFERENCES_STORAGE_KEY,
			JSON.stringify({ volume: normalizeVolume(preferences.volume), isMuted: preferences.isMuted })
		);
	} catch {
		// Playback remains available when browser storage is unavailable.
	}
}
