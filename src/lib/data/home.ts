import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import type { CatalogTrack, MusicCollection } from '#lib/types/music';
import { requireMusicText, requireNonnegativeMusicNumber } from '#lib/data/tracks';

type ApiSchemas = components['schemas'];

type WeeklyListeningSummary = { newSongs: string; listeningTime: string; streak: string };

export function formatWeeklyListeningStats(
	stats: ApiSchemas['ListeningStatsResponse']
): WeeklyListeningSummary {
	const newSongs = requireNonnegativeMusicNumber(stats.tracksThisWeek, 'tracksThisWeek');
	const seconds = requireNonnegativeMusicNumber(stats.secondsThisWeek, 'secondsThisWeek');
	const streakDays = requireNonnegativeMusicNumber(stats.streakDays, 'streakDays');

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

export function toMixCollection(mix: ApiSchemas['MixApplicationResponse']): MusicCollection {
	const coverTrack = mix.items[0];

	return {
		id: requireMusicText(mix.id, 'mix ID'),
		title: requireMusicText(mix.title, 'mix title'),
		subtitle: mix.subtitle ?? null,
		coverSrc: coverTrack
			? coverPath({
					kind: 'tracks',
					id: requireMusicText(coverTrack.trackId, 'mix track ID'),
					size: 'medium'
				})
			: undefined
	};
}

export function toMixTracks(mix: ApiSchemas['MixApplicationResponse']): CatalogTrack[] {
	return mix.items.map((track) => ({
		id: requireMusicText(track.trackId, 'mix track ID'),
		title: requireMusicText(track.title, 'mix track title'),
		artist: requireMusicText(track.artist ?? '', 'mix track artist', {
			allowEmpty: true
		}),
		durationSeconds: requireNonnegativeMusicNumber(track.durationSeconds, 'mix track duration'),
		coverSrc: coverPath({ kind: 'tracks', id: track.trackId, size: 'medium' })
	}));
}

export function toPlaylistCollection(
	playlist: ApiSchemas['PlayListApplicationResponse']
): MusicCollection {
	const id = requireMusicText(playlist.id, 'playlist ID');
	const trackCount = Number(playlist.trackCount);

	return {
		id,
		title: requireMusicText(playlist.name, 'playlist name'),
		subtitle: 'Your playlist',
		...(Number.isSafeInteger(trackCount) && trackCount >= 0 ? { trackCount } : {}),
		coverSrc: coverPath({ kind: 'playlists', id, size: 'medium' })
	};
}
