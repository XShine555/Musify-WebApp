import type { TrackCoauthor } from '#lib/types/music';

export class CoauthorSyncError extends Error {
	constructor(message: string) {
		super(message);
	}
}

export type CoauthorChanges = {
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
