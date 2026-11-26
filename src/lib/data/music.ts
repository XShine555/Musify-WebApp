import type { components } from '#lib/api/schema';
import type { CoauthorStatus, ManagedTrack, TrackCoauthor } from '#lib/types/music';
import { toCatalogTrack } from '#lib/data/tracks';

type UserTrackResponse = components['schemas']['UserTrackApplicationResponse'];

const COAUTHOR_STATUSES: readonly CoauthorStatus[] = ['Pending', 'Accepted', 'Rejected'];

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function isCoauthorStatus(value: unknown): value is CoauthorStatus {
	return COAUTHOR_STATUSES.some((status) => status === value);
}

// Invitations carry every status; accepted coauthors missing from them are added as accepted.
export function toTrackCoauthors(
	coauthors: UserTrackResponse['coauthors'],
	invites: UserTrackResponse['coauthorInvites']
): TrackCoauthor[] {
	if (!Array.isArray(coauthors) || !Array.isArray(invites)) {
		throw new Error('Musify returned invalid song coauthors.');
	}

	const result: TrackCoauthor[] = invites.map((invite) => {
		if (
			!isNonEmptyString(invite?.userId) ||
			!isNonEmptyString(invite.name) ||
			!isCoauthorStatus(invite.status)
		) {
			throw new Error('Musify returned an invalid coauthor invitation.');
		}

		return { userId: invite.userId, name: invite.name, status: invite.status };
	});

	for (const coauthor of coauthors) {
		if (!isNonEmptyString(coauthor?.id) || !isNonEmptyString(coauthor.name)) {
			throw new Error('Musify returned an invalid coauthor.');
		}

		if (!result.some((item) => item.userId === coauthor.id)) {
			result.push({ userId: coauthor.id, name: coauthor.name, status: 'Accepted' });
		}
	}

	return result;
}

export function toManagedTrack(track: UserTrackResponse): ManagedTrack {
	if (
		!['Pending', 'Processing', 'Completed', 'Failed'].includes(track.audioStatus) ||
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
		audioStatus: track.audioStatus,
		genres: [...track.tags],
		isExplicit: track.isExplicit,
		coauthors: toTrackCoauthors(track.coauthors, track.coauthorInvites),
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
