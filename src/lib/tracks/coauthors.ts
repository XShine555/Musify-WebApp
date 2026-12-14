import { isTrackCoauthor } from '#lib/data/music';
import type { TrackCoauthor } from '#lib/types/music';

export type CoauthorCandidate = { id: string; name: string };

class CoauthorSyncError extends Error {
	constructor(message: string) {
		super(message);
	}
}

type CoauthorChanges = {
	invitedUserIds: string[];
	removedUserIds: string[];
};

// Users kept from the original list are left as they are, including pending and rejected invitations.
export function diffCoauthors(
	original: readonly TrackCoauthor[],
	next: readonly TrackCoauthor[]
): CoauthorChanges {
	const originalIds = new Set(original.map((coauthor) => coauthor.userId));
	const nextIds = new Set(next.map((coauthor) => coauthor.userId));

	return {
		invitedUserIds: next
			.filter((coauthor) => !originalIds.has(coauthor.userId))
			.map((coauthor) => coauthor.userId),
		removedUserIds: original
			.filter((coauthor) => !nextIds.has(coauthor.userId))
			.map((coauthor) => coauthor.userId)
	};
}

export async function loadTrackCoauthorIds(
	trackId: string,
	signal: AbortSignal
): Promise<string[]> {
	const response = await fetch(`/api/tracks/${encodeURIComponent(trackId)}/coauthors`, {
		cache: 'no-store',
		signal
	});

	if (!response.ok) {
		throw new CoauthorSyncError(`The coauthors could not be loaded (${response.status}).`);
	}

	const members: unknown = await response.json();
	if (!Array.isArray(members)) {
		throw new CoauthorSyncError('Musify returned invalid song coauthors.');
	}

	return members.map((member: unknown) => {
		if (
			!member ||
			typeof member !== 'object' ||
			!('userId' in member) ||
			typeof member.userId !== 'string'
		) {
			throw new CoauthorSyncError('Musify returned an invalid coauthor ID.');
		}

		return member.userId;
	});
}

/** Accepted coauthors and pending invitations of a song, for its owner. */
export async function loadTrackCoauthors(
	trackId: string,
	signal: AbortSignal
): Promise<TrackCoauthor[]> {
	const response = await fetch(`/api/tracks/${encodeURIComponent(trackId)}/coauthors`, {
		cache: 'no-store',
		signal
	});

	if (!response.ok) {
		throw new CoauthorSyncError(`The coauthors could not be loaded (${response.status}).`);
	}

	const members: unknown = await response.json();
	if (!Array.isArray(members) || !members.every(isTrackCoauthor)) {
		throw new CoauthorSyncError('Musify returned invalid song coauthors.');
	}

	return members;
}

/** Users whose name matches the text, as possible coauthors. */
export async function searchCoauthorCandidates(
	text: string,
	signal: AbortSignal
): Promise<CoauthorCandidate[]> {
	const response = await fetch(`/api/search/users?query=${encodeURIComponent(text)}`, {
		signal,
		cache: 'no-store'
	});
	if (!response.ok) {
		throw new Error(`User search failed (${response.status}).`);
	}

	const body: unknown = await response.json();
	const users = body && typeof body === 'object' && 'users' in body ? body.users : null;
	if (!Array.isArray(users)) {
		throw new Error('Invalid user search response.');
	}

	return users.filter(
		(user): user is CoauthorCandidate =>
			typeof user?.id === 'string' && typeof user.name === 'string' && user.name.trim() !== ''
	);
}

export async function syncTrackCoauthors(options: {
	request: typeof fetch;
	trackId: string;
	changes: CoauthorChanges;
	signal: AbortSignal;
}): Promise<void> {
	const { request, trackId, changes, signal } = options;
	const trackPath = `/api/tracks/${encodeURIComponent(trackId)}/coauthors`;

	for (const userId of changes.removedUserIds) {
		const response = await request(`${trackPath}/${encodeURIComponent(userId)}`, {
			method: 'DELETE',
			signal,
			cache: 'no-store'
		});
		if (response.status !== 204) {
			throw new CoauthorSyncError(`A coauthor could not be removed (${response.status}).`);
		}
	}

	if (changes.invitedUserIds.length === 0) {
		return;
	}

	const response = await request(trackPath, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ userIds: changes.invitedUserIds }),
		signal,
		cache: 'no-store'
	});
	if (!response.ok) {
		throw new CoauthorSyncError(`The coauthors could not be invited (${response.status}).`);
	}
}
