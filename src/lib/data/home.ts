import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import {
	createGuard,
	isNonnegativeNumber,
	isNullable,
	isOptional,
	isString,
	isText,
	parseCount,
	requireValid,
	toNumber
} from '#lib/data/guards';
import { toPlaylist } from '#lib/data/playlists';
import { toCatalogTrack } from '#lib/data/tracks';
import type { CatalogTrack, FeaturedPlaylist, MusicCollection } from '#lib/types/music';

type ApiSchemas = components['schemas'];

type WeeklyListeningSummary = { newSongs: string; listeningTime: string; streak: string };

export function formatWeeklyListeningStats(
	stats: ApiSchemas['ListeningStatsResponse']
): WeeklyListeningSummary {
	const newSongs = parseCount(stats.tracksThisWeek);
	const seconds = toNumber(stats.secondsThisWeek);
	const streakDays = parseCount(stats.streakDays);

	if (!isNonnegativeNumber(seconds)) {
		throw new Error('Musify returned an invalid listening time.');
	}

	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);

	return {
		newSongs: String(newSongs),
		listeningTime: `${hours}h ${minutes}m`,
		streak: `${streakDays} ${streakDays === 1 ? 'day' : 'days'}`
	};
}

const isMusicCollection = createGuard<MusicCollection>({
	id: isText,
	title: isText,
	subtitle: isNullable(isString),
	coverSrc: isOptional(isString),
	trackCount: isOptional(isNonnegativeNumber)
});

const MIX_TEXTS: Record<ApiSchemas['MixKind'], Pick<MusicCollection, 'title' | 'subtitle'>> = {
	Discovery: {
		title: 'Discovery',
		subtitle: 'Songs from your library you have not played yet.'
	},
	Daily: {
		title: 'Your daily mix',
		subtitle: 'What you play the most, with a few surprises from your library.'
	}
};

export function toMixCollection(mix: ApiSchemas['MixApplicationResponse']): MusicCollection {
	const coverTrack = mix.items[0];
	// An API older than this app sends its own texts and no kind.
	const { title, subtitle } = MIX_TEXTS[mix.kind] ?? mix;

	return requireValid(
		isMusicCollection,
		{
			id: mix.id,
			title,
			subtitle: subtitle ?? null,
			coverSrc: coverTrack
				? coverPath({ kind: 'tracks', id: coverTrack.trackId, size: 'medium' })
				: undefined
		},
		'mix'
	);
}

export function toMixTracks(mix: ApiSchemas['MixApplicationResponse']): CatalogTrack[] {
	return mix.items.map((track) =>
		toCatalogTrack({ ...track, id: track.trackId, duration: track.durationSeconds })
	);
}

export function toPlaylistCollection(playlist: ApiSchemas['PlayListResponse']): MusicCollection {
	const trackCount = toNumber(playlist.trackCount);

	return requireValid(
		isMusicCollection,
		{
			id: playlist.id,
			title: playlist.name,
			subtitle: 'Your playlist',
			...(isNonnegativeNumber(trackCount) ? { trackCount } : {}),
			coverSrc: coverPath({ kind: 'playlists', id: playlist.id, size: 'medium' })
		},
		'playlist'
	);
}

/** The playlist an administrator chose for Home, with the songs of it that are played the most. */
export function toFeaturedPlaylist(
	featured: ApiSchemas['FeaturedPlayListResponse']
): FeaturedPlaylist {
	const { id, name, ownerName, description, trackCount, coverSrc } = toPlaylist(featured.playList);
	const durationSeconds = toNumber(featured.durationSeconds);

	if (!isNonnegativeNumber(durationSeconds)) {
		throw new Error('Musify returned an invalid featured playlist duration.');
	}

	return {
		id,
		name,
		ownerName,
		description,
		trackCount,
		coverSrc,
		durationSeconds,
		mostPlayedTracks: featured.mostPlayedTracks.map(toCatalogTrack)
	};
}
