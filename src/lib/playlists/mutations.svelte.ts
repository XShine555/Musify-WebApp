export const PLAYLIST_MUTATION_CONTEXT = Symbol('playlist-mutations');

type Operation = 'delete' | 'remove';
type MutationStatus = 'pending' | 'uncertain';
export type PlaylistMutationState = Record<Operation, Record<string, MutationStatus>>;

export function createPlaylistMutationState(): PlaylistMutationState {
	return { delete: {}, remove: {} };
}

export class PlaylistMutationCoordinator {
	constructor(private locks: PlaylistMutationState) {}

	status(operation: Operation, playlistId: string, trackId?: string): MutationStatus | null {
		return this.locks[operation][this.createKey(operation, playlistId, trackId)] ?? null;
	}

	isLocked(operation: Operation, playlistId: string, trackId?: string): boolean {
		return this.status(operation, playlistId, trackId) !== null;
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

	begin(operation: Operation, playlistId: string, trackId?: string): boolean {
		const key = this.createKey(operation, playlistId, trackId);
		if (this.locks[operation][key]) {
			return false;
		}

		this.locks[operation][key] = 'pending';

		return true;
	}

	complete(operation: Operation, playlistId: string, trackId?: string): void {
		delete this.locks[operation][this.createKey(operation, playlistId, trackId)];
	}

	markUncertain(operation: Operation, playlistId: string, trackId?: string): void {
		this.locks[operation][this.createKey(operation, playlistId, trackId)] = 'uncertain';
	}

	private createKey(operation: Operation, playlistId: string, trackId?: string): string {
		if (operation === 'delete') {
			return playlistId;
		}

		if (!trackId) {
			throw new Error('A track ID is required for playlist song removal.');
		}

		return `${playlistId}\u0000${trackId}`;
	}
}
