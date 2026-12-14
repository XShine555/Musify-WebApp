import { isRecord } from '#lib/data/guards';
import type { components } from '#lib/api/schema';
import type { CoauthorStatus, ManagedTrack, TrackCoauthor } from '#lib/types/music';
import { toCatalogTrack } from '#lib/data/tracks';

type TrackResponse = components['schemas']['TrackResponse'];
type CoauthorMembersResponse = components['schemas']['CoAuthorMembersResponse'];

const COAUTHOR_STATUSES: readonly CoauthorStatus[] = ['Pending', 'Accepted'];

export const AUDIO_STATUSES: readonly ManagedTrack['audioStatus'][] = [
	'Pending',
	'Processing',
	'Completed',
	'Failed'
];

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function isCoauthorStatus(value: unknown): value is CoauthorStatus {
	return COAUTHOR_STATUSES.some((status) => status === value);
}

// Track lists carry only accepted coauthors; pending invitations come from the members endpoint.
export function toTrackCoauthors(coauthors: TrackResponse['coAuthors']): TrackCoauthor[] {
	if (!Array.isArray(coauthors)) {
		throw new Error('Musify returned invalid song coauthors.');
	}

	return coauthors.map((coauthor) => {
		if (!isNonEmptyString(coauthor?.userId) || !isNonEmptyString(coauthor.name)) {
			throw new Error('Musify returned an invalid coauthor.');
		}

		return { userId: coauthor.userId, name: coauthor.name, status: 'Accepted' };
	});
}

export function toTrackCoauthorMembers(response: CoauthorMembersResponse): TrackCoauthor[] {
	if (!Array.isArray(response?.items)) {
		throw new Error('Musify returned invalid song coauthors.');
	}

	return response.items.map((member) => {
		if (
			!isNonEmptyString(member?.userId) ||
			!isNonEmptyString(member.name) ||
			!isCoauthorStatus(member.status)
		) {
			throw new Error('Musify returned an invalid coauthor invitation.');
		}

		return { userId: member.userId, name: member.name, status: member.status };
	});
}

export function toManagedTrack(track: TrackResponse): ManagedTrack {
	if (
		!isNonEmptyString(track.ownerUserId) ||
		!AUDIO_STATUSES.includes(track.audioStatus) ||
		!Array.isArray(track.tags) ||
		!track.tags.every((genre) => typeof genre === 'string' && genre.trim()) ||
		typeof track.isExplicit !== 'boolean'
	) {
		throw new Error('Musify returned invalid song processing metadata.');
	}

	const createdAt =
		typeof track.createdAt === 'string' && Number.isFinite(Date.parse(track.createdAt))
			? track.createdAt
			: undefined;

	return {
		...toCatalogTrack(track),
		ownerUserId: track.ownerUserId,
		audioStatus: track.audioStatus,
		genres: [...track.tags],
		isExplicit: track.isExplicit,
		coauthors: toTrackCoauthors(track.coAuthors),
		createdAt
	};
}

export function describeProcessingStatus(status: ManagedTrack['audioStatus']): string {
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

function isOptionalString(value: unknown): boolean {
	return value === undefined || typeof value === 'string';
}

/** Checks a coauthor sent by this app's music API routes. */
export function isTrackCoauthor(value: unknown): value is TrackCoauthor {
	return (
		typeof value === 'object' &&
		value !== null &&
		'userId' in value &&
		isNonEmptyString(value.userId) &&
		'name' in value &&
		isNonEmptyString(value.name) &&
		'status' in value &&
		isCoauthorStatus(value.status)
	);
}

/** Checks a song sent by this app's music API route. */
export function isManagedTrack(value: unknown): value is ManagedTrack {
	if (!isRecord(value)) {
		return false;
	}

	const track = value;

	return (
		isNonEmptyString(track.id) &&
		typeof track.title === 'string' &&
		typeof track.artist === 'string' &&
		isNonEmptyString(track.ownerUserId) &&
		typeof track.durationSeconds === 'number' &&
		AUDIO_STATUSES.some((status) => status === track.audioStatus) &&
		Array.isArray(track.genres) &&
		track.genres.every((genre) => typeof genre === 'string') &&
		typeof track.isExplicit === 'boolean' &&
		Array.isArray(track.coauthors) &&
		track.coauthors.every(isTrackCoauthor) &&
		isOptionalString(track.coverSrc) &&
		isOptionalString(track.createdAt) &&
		isOptionalString(track.albumTitle) &&
		(track.playbackAvailable === undefined || typeof track.playbackAvailable === 'boolean')
	);
}
