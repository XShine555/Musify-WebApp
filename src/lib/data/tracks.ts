import type { components } from '#lib/api/schema';
import type { CatalogTrack } from '#lib/types/music';

type ApiSchemas = components['schemas'];

export function requireMusicText(value: unknown, field: string, allowEmpty = false): string {
	if (typeof value !== 'string' || (!allowEmpty && !value.trim())) {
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

export function toCatalogTrack(
	track: Pick<ApiSchemas['TrackApplicationResponse'], 'id' | 'title' | 'artist' | 'duration'>
): CatalogTrack {
	const id = requireMusicText(track.id, 'track ID');

	return {
		id,
		title: requireMusicText(track.title, 'track title'),
		artist: requireMusicText(track.artist ?? '', 'track artist', true),
		coverSrc: `/api/tracks/${encodeURIComponent(id)}/cover?size=medium`,
		durationSeconds: requireNonnegativeMusicNumber(track.duration, 'track duration')
	};
}

export function formatTrackDuration(durationSeconds: number): string {
	return `${Math.floor(durationSeconds / 60)}:${Math.floor(durationSeconds % 60)
		.toString()
		.padStart(2, '0')}`;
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
