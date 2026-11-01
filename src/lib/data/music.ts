import type { components } from '../api/schema';
import type { ManagedTrack } from '../types/music';
import { toCatalogTrack } from './home';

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

	return { ...toCatalogTrack(track), audioStatus: track.audioStatus, genres: [...track.tags] };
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
