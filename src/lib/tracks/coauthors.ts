import { isTrackCoauthor } from '#lib/data/music';
import type { TrackCoauthor } from '#lib/types/music';
import { requestJson } from '#lib/utils/mutation';

export type CoauthorCandidate = { id: string; name: string };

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
		throw new Error(`The coauthors could not be loaded (${response.status}).`);
	}

	const members: unknown = await response.json();
	if (!Array.isArray(members) || !members.every(isTrackCoauthor)) {
		throw new Error('Musify returned invalid song coauthors.');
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
		// A missing coauthor was taken off by an earlier attempt, so saving again can continue.
		if (response.status !== 204 && response.status !== 404) {
			throw new Error(`A coauthor could not be removed (${response.status}).`);
		}
	}

	if (changes.invitedUserIds.length === 0) {
		return;
	}

	await requestJson({
		request,
		path: trackPath,
		method: 'POST',
		body: { userIds: changes.invitedUserIds },
		signal,
		failureMessage: 'The coauthors could not be invited',
		uncertainMessage: 'The coauthors may not have been invited. Reopen the song to check.'
	});
}
