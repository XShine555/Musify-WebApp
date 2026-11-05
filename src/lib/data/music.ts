import type { components } from '#lib/api/schema';
import type { ManagedTrack } from '#lib/types/music';
import { toCatalogTrack } from '#lib/data/tracks';

export function toManagedTrack(
	track: components['schemas']['TrackApplicationResponse']
): ManagedTrack {
	if (
		!['Pending', 'Processing', 'Completed', 'Failed'].includes(track.audioStatus) ||
		!Array.isArray(track.tags) ||
		!track.tags.every((genre) => typeof genre === 'string' && genre.trim())
	) {
		throw new Error('Musify returned invalid song processing metadata.');
	}

	const createdAt =
		typeof track.createdAt === 'string' && Number.isFinite(Date.parse(track.createdAt))
			? track.createdAt
			: undefined;

	return {
		...toCatalogTrack(track),
		audioStatus: track.audioStatus,
		genres: [...track.tags],
		createdAt
	};
}

export function describeProcessingStatus(status: ManagedTrack['audioStatus']) {
	switch (status) {
		case 'Pending':
			return 'Queued';
		case 'Completed':
			return 'Processed';
		case 'Failed':
			return 'Errors';
		case 'Processing':
			return 'Processing';
	}
}
