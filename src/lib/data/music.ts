import type { components } from '#lib/api/schema';
import {
	createGuard,
	isBoolean,
	isListOf,
	isOneOf,
	isOptional,
	isString,
	isText,
	requireValid
} from '#lib/data/guards';
import { catalogTrackFields, toCatalogTrack } from '#lib/data/tracks';
import type { ManagedTrack, TrackCoauthor } from '#lib/types/music';

type TrackResponse = components['schemas']['TrackResponse'];
type CoauthorMembersResponse = components['schemas']['CoAuthorMembersResponse'];

export const AUDIO_STATUSES: readonly ManagedTrack['audioStatus'][] = [
	'Pending',
	'Processing',
	'Completed',
	'Failed'
];

export const isTrackCoauthor = createGuard<TrackCoauthor>({
	userId: isText,
	name: isText,
	status: isOneOf(['Pending', 'Accepted'])
});

export const isManagedTrack = createGuard<ManagedTrack>({
	...catalogTrackFields,
	ownerUserId: isText,
	audioStatus: isOneOf(AUDIO_STATUSES),
	genres: isListOf(isText),
	isExplicit: isBoolean,
	coauthors: isListOf(isTrackCoauthor),
	createdAt: isOptional(isString)
});

function toTrackCoauthor(coauthor: {
	userId: string;
	name: string;
	status: string;
}): TrackCoauthor {
	const { userId, name, status } = coauthor;

	return requireValid(isTrackCoauthor, { userId, name, status }, 'coauthor');
}

// Track lists carry only accepted coauthors; pending invitations come from the members endpoint.
export function toTrackCoauthors(coauthors: TrackResponse['coAuthors']): TrackCoauthor[] {
	return coauthors.map((coauthor) => toTrackCoauthor({ ...coauthor, status: 'Accepted' }));
}

export function toTrackCoauthorMembers(response: CoauthorMembersResponse): TrackCoauthor[] {
	return response.items.map(toTrackCoauthor);
}

export function toManagedTrack(track: TrackResponse): ManagedTrack {
	const hasCreationDate =
		typeof track.createdAt === 'string' && Number.isFinite(Date.parse(track.createdAt));

	return requireValid(
		isManagedTrack,
		{
			...toCatalogTrack(track),
			ownerUserId: track.ownerUserId,
			audioStatus: track.audioStatus,
			genres: track.tags,
			isExplicit: track.isExplicit,
			coauthors: toTrackCoauthors(track.coAuthors),
			createdAt: hasCreationDate ? track.createdAt : undefined
		},
		'song'
	);
}

/** Only a song whose audio is processed can be streamed. */
export function isManagedTrackPlayable(track: ManagedTrack): boolean {
	return track.audioStatus === 'Completed' && track.playbackAvailable !== false;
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
