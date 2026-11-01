import type { components } from '#lib/api/schema.d.ts';
import type { CatalogTrack, MusicCollection } from '#lib/types/music';

type ApiSchemas = components['schemas'];

function requireText(value: unknown, field: string, allowEmpty = false): string {
	if (typeof value !== 'string' || (!allowEmpty && !value.trim())) {
		throw new Error(`Musify returned an invalid ${field}.`);
	}

	return value;
}

function requireNonnegativeNumber(value: number | string, field: string): number {
	if (typeof value !== 'number' && typeof value !== 'string') {
		throw new Error(`Musify returned an invalid ${field}.`);
	}

	if (typeof value === 'string' && !value.trim()) {
		throw new Error(`Musify returned an invalid ${field}.`);
	}

	const numericValue = Number(value);

	if (!Number.isFinite(numericValue) || numericValue < 0) {
		throw new Error(`Musify returned an invalid ${field}.`);
	}

	return numericValue;
}

export function formatWeeklyListeningStats(stats: ApiSchemas['ListeningStatsResponse']) {
	const newSongs = requireNonnegativeNumber(stats.tracksThisWeek, 'tracksThisWeek');
	const seconds = requireNonnegativeNumber(stats.secondsThisWeek, 'secondsThisWeek');
	const streakDays = requireNonnegativeNumber(stats.streakDays, 'streakDays');

	if (!Number.isInteger(newSongs) || !Number.isInteger(streakDays)) {
		throw new Error('Musify returned a non-integer listening count.');
	}

	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);

	return {
		newSongs: String(newSongs),
		listeningTime: `${hours}h ${minutes}m`,
		streak: `${streakDays} ${streakDays === 1 ? 'day' : 'days'}`
	};
}

export function toCatalogTrack(
	track: Pick<ApiSchemas['TrackApplicationResponse'], 'id' | 'title' | 'artist' | 'duration'>
): CatalogTrack {
	const id = requireText(track.id, 'track ID');

	return {
		id,
		title: requireText(track.title, 'track title'),
		artist: requireText(track.artist ?? '', 'track artist', true),
		coverSrc: `/api/tracks/${encodeURIComponent(id)}/cover?size=medium`,
		durationSeconds: requireNonnegativeNumber(track.duration, 'track duration')
	};
}

export function toMixCollection(mix: ApiSchemas['MixApplicationResponse']): MusicCollection {
	const coverTrack = mix.items[0];

	return {
		id: requireText(mix.id, 'mix ID'),
		title: requireText(mix.title, 'mix title'),
		subtitle: mix.subtitle ?? null,
		coverSrc: coverTrack
			? `/api/tracks/${encodeURIComponent(requireText(coverTrack.trackId, 'mix track ID'))}/cover?size=medium`
			: undefined
	};
}

export function toMixTracks(mix: ApiSchemas['MixApplicationResponse']): CatalogTrack[] {
	return mix.items.map((track) => ({
		id: requireText(track.trackId, 'mix track ID'),
		title: requireText(track.title, 'mix track title'),
		artist: requireText(track.artist ?? '', 'mix track artist', true),
		durationSeconds: requireNonnegativeNumber(track.durationSeconds, 'mix track duration'),
		coverSrc: `/api/tracks/${encodeURIComponent(track.trackId)}/cover?size=medium`
	}));
}

export function toPlaylistCollection(
	playlist: ApiSchemas['PlayListApplicationResponse']
): MusicCollection {
	const id = requireText(playlist.id, 'playlist ID');
	const trackCount = Number(playlist.trackCount);

	return {
		id,
		title: requireText(playlist.name, 'playlist name'),
		subtitle: 'Your playlist',
		...(Number.isSafeInteger(trackCount) && trackCount >= 0 ? { trackCount } : {}),
		coverSrc: `/api/playlists/${encodeURIComponent(id)}/cover?size=medium`
	};
}
