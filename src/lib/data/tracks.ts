import type { components } from '#lib/api/schema';
import { coverPath } from '#lib/data/artwork';
import type { CatalogTrack, TrackAlbum } from '#lib/types/music';

type ApiSchemas = components['schemas'];

export function requireMusicText(
	value: unknown,
	field: string,
	options: { allowEmpty: boolean } = { allowEmpty: false }
): string {
	if (typeof value !== 'string' || (!options.allowEmpty && !value.trim())) {
		throw new Error(`Musify returned an invalid ${field}.`);
	}

	return value;
}

export function requireNonnegativeMusicNumber(value: number | string, field: string): number {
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

function toTrackAlbums(albums: readonly TrackAlbum[]): TrackAlbum[] {
	if (!Array.isArray(albums)) {
		throw new Error('Musify returned invalid song albums.');
	}

	return albums.map((album) => ({
		id: requireMusicText(album?.id, 'album ID'),
		title: requireMusicText(album.title, 'album title')
	}));
}

export function toCatalogTrack(
	track: Pick<ApiSchemas['TrackResponse'], 'id' | 'title' | 'artist' | 'duration'> &
		Partial<Pick<ApiSchemas['TrackResponse'], 'albums'>>
): CatalogTrack {
	const id = requireMusicText(track.id, 'track ID');

	return {
		id,
		title: requireMusicText(track.title, 'track title'),
		artist: requireMusicText(track.artist ?? '', 'track artist', { allowEmpty: true }),
		coverSrc: coverPath({ kind: 'tracks', id, size: 'medium' }),
		durationSeconds: requireNonnegativeMusicNumber(track.duration, 'track duration'),
		...(track.albums === undefined ? {} : { albums: toTrackAlbums(track.albums) })
	};
}

const SECONDS_PER_MINUTE = 60;

/** Whole minutes and the remaining whole seconds; a negative duration counts as zero. */
function splitDuration(durationSeconds: number): { minutes: number; seconds: string } {
	const wholeSeconds = Math.max(0, Math.floor(durationSeconds));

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

const ADDED_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});

// A missing or unreadable date stays blank instead of showing an invented one.
export function formatAddedDate(createdAt: string | undefined): string {
	if (!createdAt || !Number.isFinite(Date.parse(createdAt))) {
		return '';
	}

	return ADDED_DATE_FORMATTER.format(new Date(createdAt));
}

/** Checks a song sent by this app's own routes. */
export function isCatalogTrack(value: unknown): value is CatalogTrack {
	return (
		typeof value === 'object' &&
		value !== null &&
		'id' in value &&
		typeof value.id === 'string' &&
		Boolean(value.id.trim()) &&
		'title' in value &&
		typeof value.title === 'string' &&
		'artist' in value &&
		typeof value.artist === 'string' &&
		'durationSeconds' in value &&
		typeof value.durationSeconds === 'number' &&
		Number.isFinite(value.durationSeconds) &&
		value.durationSeconds >= 0 &&
		(!('coverSrc' in value) || typeof value.coverSrc === 'string') &&
		(!('playbackAvailable' in value) || typeof value.playbackAvailable === 'boolean')
	);
}
