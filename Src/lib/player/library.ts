import type { CatalogTrack } from '#lib/types/music';

export type LibraryState = {
	likedTrackIds: readonly string[] | null;
	pendingLikeId: string | null;
	pendingPlaylistId: string | null;
	error: 'favorites' | 'playlist' | 'empty-playlist' | null;
};

export class LibraryController {
	private state: LibraryState = {
		likedTrackIds: null,
		pendingLikeId: null,
		pendingPlaylistId: null,
		error: null
	};
	private listeners = new Set<(state: LibraryState) => void>();
	private playlistRequest: AbortController | null = null;
	private favoritesRequest = new AbortController();
	private isDisposed = false;

	constructor(
		private fetcher: typeof fetch,
		private playTracks: (tracks: CatalogTrack[]) => void,
		private queueTracks: (tracks: CatalogTrack[], placement: 'next' | 'end') => void
	) {}

	subscribe(listener: (state: LibraryState) => void) {
		this.listeners.add(listener);
		listener(this.state);

		return () => {
			this.listeners.delete(listener);
		};
	}

	private update(changes: Partial<LibraryState>) {
		if (this.isDisposed) {
			return;
		}

		this.state = { ...this.state, ...changes };
		this.listeners.forEach((listener) => listener(this.state));
	}

	async refreshFavorites() {
		try {
			const response = await this.fetcher('/api/likes', {
				cache: 'no-store',
				signal: this.favoritesRequest.signal
			});
			const trackIds: unknown = response.ok ? await response.json() : null;

			if (
				!Array.isArray(trackIds) ||
				!trackIds.every((id) => typeof id === 'string' && id.trim())
			) {
				throw new Error('Invalid favorites response.');
			}

			this.update({ likedTrackIds: trackIds, error: null });
		} catch {
			this.update({ likedTrackIds: null, error: 'favorites' });
		}
	}

	async toggleLike(trackId: string) {
		if (this.isDisposed || this.state.likedTrackIds === null || this.state.pendingLikeId) {
			return;
		}

		this.update({ pendingLikeId: trackId, error: null });

		try {
			const response = await this.fetcher('/api/likes/toggle', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ trackId })
			});
			const isLiked: unknown = response.ok ? await response.json() : null;

			if (typeof isLiked !== 'boolean') {
				throw new Error('Invalid favorite mutation response.');
			}

			const trackIds = (this.state.likedTrackIds ?? []).filter((id) => id !== trackId);
			this.update({ likedTrackIds: isLiked ? [...trackIds, trackId] : trackIds });
		} catch {
			// A lost response may follow a committed toggle. Read the server state; never retry the mutation.
			this.update({ likedTrackIds: null, error: 'favorites' });
			await this.refreshFavorites();
		} finally {
			this.update({ pendingLikeId: null });
		}
	}

	cancelPlaylist() {
		this.playlistRequest?.abort();
		this.playlistRequest = null;
		this.update({ pendingPlaylistId: null });
	}

	async playPlaylist(playlistId: string) {
		return this.loadPlaylistTracks(playlistId, (tracks) => this.playTracks(tracks));
	}

	async queuePlaylist(playlistId: string, placement: 'next' | 'end') {
		return this.loadPlaylistTracks(playlistId, (tracks) => this.queueTracks(tracks, placement));
	}

	private async loadPlaylistTracks(
		playlistId: string,
		onTracks: (tracks: CatalogTrack[]) => void
	): Promise<boolean> {
		if (this.isDisposed) {
			return false;
		}

		this.cancelPlaylist();
		const request = new AbortController();
		this.playlistRequest = request;
		this.update({ pendingPlaylistId: playlistId, error: null });

		let completed = false;
		try {
			const response = await this.fetcher(
				`/api/playlists/${encodeURIComponent(playlistId)}/tracks`,
				{
					cache: 'no-store',
					signal: request.signal
				}
			);
			const tracks: unknown = response.ok ? await response.json() : null;

			if (!Array.isArray(tracks) || !tracks.every(isCatalogTrack)) {
				throw new Error('Invalid playlist response.');
			}

			if (!request.signal.aborted && !this.isDisposed) {
				if (tracks.length) {
					onTracks(tracks);
					completed = true;
				} else {
					this.update({ error: 'empty-playlist' });
				}
			}
		} catch {
			if (!request.signal.aborted) {
				this.update({ error: 'playlist' });
			}
		} finally {
			if (this.playlistRequest === request) {
				this.playlistRequest = null;
				this.update({ pendingPlaylistId: null });
			}
		}

		return completed;
	}

	dispose() {
		this.isDisposed = true;
		this.cancelPlaylist();
		this.favoritesRequest.abort();
		this.listeners.clear();
	}
}

function isCatalogTrack(value: unknown): value is CatalogTrack {
	return (
		typeof value === 'object' &&
		value !== null &&
		'id' in value &&
		typeof value.id === 'string' &&
		Boolean(value.id.trim()) &&
		'title' in value &&
		typeof value.title === 'string' &&
		'artist' in value &&
		typeof value.artist === 'string' &&
		'durationSeconds' in value &&
		typeof value.durationSeconds === 'number' &&
		Number.isFinite(value.durationSeconds) &&
		value.durationSeconds >= 0 &&
		(!('coverSrc' in value) || typeof value.coverSrc === 'string')
	);
}
