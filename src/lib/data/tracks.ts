import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import {
	createGuard,
	isBoolean,
	isListOf,
	isNonnegativeNumber,
	isOptional,
	isString,
	isText,
	requireValid,
	toNumber
} from '#lib/data/guards';
import type { CatalogTrack, TrackAlbum } from '#lib/types/music';

type ApiSchemas = components['schemas'];

const isTrackAlbum = createGuard<TrackAlbum>({ id: isText, title: isText });

export const catalogTrackFields = {
	id: isText,
	title: isText,
	artist: isString,
	coverSrc: isOptional(isString),
	playbackAvailable: isOptional(isBoolean),
	durationSeconds: isNonnegativeNumber,
	albums: isOptional(isListOf(isTrackAlbum)),
	addedAt: isOptional(isString)
};

export const isCatalogTrack = createGuard<CatalogTrack>(catalogTrackFields);

export function toCatalogTrack(
	track: Pick<ApiSchemas['TrackResponse'], 'id' | 'title' | 'artist' | 'duration'> &
		Partial<Pick<ApiSchemas['AddedTrackResponse'], 'albums' | 'addedAt'>>
): CatalogTrack {
	return requireValid(
		isCatalogTrack,
		{
			id: track.id,
			title: track.title,
			artist: track.artist ?? '',
			coverSrc: coverPath({ kind: 'tracks', id: track.id, size: 'medium' }),
			durationSeconds: toNumber(track.duration),
			...(track.albums === undefined
				? {}
				: { albums: track.albums.map(({ id, title }) => ({ id, title })) }),
			...(track.addedAt === undefined ? {} : { addedAt: track.addedAt })
		},
		'song'
	);
}

const SECONDS_PER_MINUTE = 60;

/** Whole minutes and the remaining whole seconds; a negative or unknown duration counts as zero. */
function splitDuration(durationSeconds: number): { minutes: number; seconds: string } {
	const wholeSeconds = Number.isFinite(durationSeconds)
		? Math.max(0, Math.floor(durationSeconds))
		: 0;

	return {
		minutes: Math.floor(wholeSeconds / SECONDS_PER_MINUTE),
		seconds: String(wholeSeconds % SECONDS_PER_MINUTE).padStart(2, '0')
	};
}

/** A clock reading such as `3:05`. */
export function formatTrackDuration(durationSeconds: number): string {
	const { minutes, seconds } = splitDuration(durationSeconds);

	return `${minutes}:${seconds}`;
}

/** A collection's total length written out, such as `3 min 05 s`. */
export function formatCollectionDuration(durationSeconds: number): string {
	const { minutes, seconds } = splitDuration(durationSeconds);

	return `${minutes} min ${seconds} s`;
}

/** The songs whose title or artist contains the text, ignoring case. */
export function filterTracks(tracks: readonly CatalogTrack[], search: string): CatalogTrack[] {
	const text = search.trim().toLowerCase();

	return tracks.filter(({ title, artist }) => `${title} ${artist}`.toLowerCase().includes(text));
}

export function sumDurations(tracks: readonly CatalogTrack[]): number {
	return tracks.reduce((total, track) => total + track.durationSeconds, 0);
}

/** A number of songs in words, such as `1 song` or `12 songs`. */
export function formatSongCount(count: number): string {
	return `${count} ${count === 1 ? 'song' : 'songs'}`;
}

const ADDED_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});

// A missing or unreadable date stays blank instead of showing an invented one.
export function formatAddedDate(addedAt: string | undefined): string {
	if (!addedAt || !Number.isFinite(Date.parse(addedAt))) {
		return '';
	}

	return ADDED_DATE_FORMATTER.format(new Date(addedAt));
}
