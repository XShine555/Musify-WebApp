export const MUTATION_CONTEXT = Symbol('mutations');

type Operation = 'delete' | 'remove';
type MutationStatus = 'pending' | 'uncertain';
type MutationState = Record<Operation, Record<string, MutationStatus>>;

export function createMutationState(): MutationState {
	return { delete: {}, remove: {} };
}

/**
 * Remembers the deletions of songs, albums and playlists, and the removals of playlist songs, that
 * are on the way or uncertain. Every view shares one, so none of them repeats a change.
 */
export class MutationCoordinator {
	constructor(private locks: MutationState) {}

	status(operation: Operation, collectionId: string, trackId?: string): MutationStatus | null {
		return this.locks[operation][this.createKey(operation, collectionId, trackId)] ?? null;
	}

	isLocked(operation: Operation, collectionId: string, trackId?: string): boolean {
		return this.status(operation, collectionId, trackId) !== null;
	}

	hasOperationLock(operation: Operation, playlistId: string): boolean {
		if (operation === 'delete') {
			return this.isLocked(operation, playlistId);
		}

		const playlistPrefix = `${playlistId}\u0000`;

		return Object.keys(this.locks.remove).some((key) => key.startsWith(playlistPrefix));
	}

	hasUncertainOperationLock(operation: Operation, playlistId: string): boolean {
		if (operation === 'delete') {
			return this.status(operation, playlistId) === 'uncertain';
		}

		const playlistPrefix = `${playlistId}\u0000`;

		return Object.entries(this.locks.remove).some(
			([key, status]) => key.startsWith(playlistPrefix) && status === 'uncertain'
		);
	}

	begin(operation: Operation, collectionId: string, trackId?: string): boolean {
		const key = this.createKey(operation, collectionId, trackId);
		if (this.locks[operation][key]) {
			return false;
		}

		this.locks[operation][key] = 'pending';

		return true;
	}

	complete(operation: Operation, collectionId: string, trackId?: string): void {
		delete this.locks[operation][this.createKey(operation, collectionId, trackId)];
	}

	markUncertain(operation: Operation, collectionId: string, trackId?: string): void {
		this.locks[operation][this.createKey(operation, collectionId, trackId)] = 'uncertain';
	}

	private createKey(operation: Operation, collectionId: string, trackId?: string): string {
		if (operation === 'delete') {
			return collectionId;
		}

		if (!trackId) {
			throw new Error('A track ID is required for playlist song removal.');
		}

		return `${collectionId}\u0000${trackId}`;
	}
}
