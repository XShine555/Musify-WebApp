import { createStreamUrl, parseTrackStream } from '#lib/data/playback';
import type { CatalogTrack } from '#lib/types/music';

import { ListenTracker } from '#lib/player/listen-tracker';

type AudioPort = Pick<
	HTMLAudioElement,
	| 'src'
	| 'currentTime'
	| 'duration'
	| 'volume'
	| 'muted'
	| 'paused'
	| 'play'
	| 'pause'
	| 'load'
	| 'removeAttribute'
	| 'addEventListener'
	| 'removeEventListener'
>;

export interface PlaybackState {
	queue: readonly CatalogTrack[];
	currentIndex: number;
	isPlaying: boolean;
	isLoading: boolean;
	positionSeconds: number;
	durationSeconds: number;
	volume: number;
	isMuted: boolean;
	isRepeating: boolean;
	isShuffling: boolean;
	error: 'stream' | 'audio' | 'playback' | null;
}

export class PlaybackController {
	private state: PlaybackState = {
		queue: [],
		currentIndex: -1,
		isPlaying: false,
		isLoading: false,
		positionSeconds: 0,
		durationSeconds: 0,
		volume: 1,
		isMuted: false,
		isRepeating: false,
		isShuffling: false,
		error: null
	};
	private subscribers = new Set<(state: PlaybackState) => void>();
	private listeners = new Map<string, EventListener>();
	private request: AbortController | null = null;
	private generation = 0;
	private isDisposed = false;
	private priorityNextCount = 0;
	private listens: ListenTracker;

	constructor(
		private audio: AudioPort,
		private fetcher: typeof fetch,
		private random: () => number = Math.random
	) {
		this.listens = new ListenTracker(fetcher);
		this.audio.volume = this.state.volume;
		this.audio.muted = this.state.isMuted;

		this.listen('play', () => {
			this.listens.resync(this.audio.currentTime);
			this.update({ isPlaying: true });
		});
		this.listen('pause', () => {
			this.listens.interrupt();
			void this.listens.flush();
			this.update({ isPlaying: false });
		});
		this.listen('timeupdate', () => {
			if (!this.audio.paused) {
				this.listens.tick(this.audio.currentTime);
			}

			this.update({ positionSeconds: this.audio.currentTime });
		});
		this.listen('durationchange', () => {
			if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
				this.update({ durationSeconds: this.audio.duration });
			}
		});
		this.listen('seeking', () => this.listens.interrupt());
		this.listen('seeked', () => this.listens.resync(this.audio.currentTime));
		this.listen('error', () => {
			this.listens.interrupt();
			void this.listens.flush();
			this.update({ isLoading: false, isPlaying: false, error: 'audio' });
		});
		this.listen('ended', () => {
			this.listens.tick(this.audio.currentTime);
			this.listens.begin(null);
			this.update({ isPlaying: false });

			if (this.state.isRepeating) {
				void this.select(this.state.currentIndex);
			} else {
				void this.next();
			}
		});
	}

	subscribe(callback: (state: PlaybackState) => void): () => void {
		this.subscribers.add(callback);
		callback(this.state);

		return () => this.subscribers.delete(callback);
	}

	async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		if (this.isDisposed || !tracks[index]) {
			return;
		}

		this.priorityNextCount = 0;
		const queue = tracks.map((track) => Object.freeze({ ...track }));
		this.update({ queue: Object.freeze(queue) });

		await this.select(index);
	}

	playNext(tracks: readonly CatalogTrack[]): void {
		this.insertTracks(tracks, 'next');
	}

	addToQueue(tracks: readonly CatalogTrack[]): void {
		this.insertTracks(tracks, 'end');
	}

	private insertTracks(tracks: readonly CatalogTrack[], placement: 'next' | 'end'): void {
		if (this.isDisposed || tracks.length === 0) {
			return;
		}

		const addedTracks = tracks.map((track) => Object.freeze({ ...track }));
		if (this.state.currentIndex < 0) {
			this.priorityNextCount = 0;
			void this.playQueue(addedTracks);
			return;
		}

		const currentIndex = this.state.currentIndex;
		const queue = [...this.state.queue];
		if (placement === 'next') {
			queue.splice(currentIndex + 1, 0, ...addedTracks);
			this.priorityNextCount += addedTracks.length;
		} else {
			queue.push(...addedTracks);
		}

		this.update({ queue: Object.freeze(queue) });
	}

	prepareQueue(tracks: readonly CatalogTrack[], index = 0, positionSeconds = 0): void {
		if (this.isDisposed || !tracks[index]) {
			return;
		}

		this.cancelPending();
		this.audio.pause();
		this.audio.removeAttribute('src');
		this.audio.load();
		this.listens.begin(null);
		this.priorityNextCount = 0;
		const queue = Object.freeze(tracks.map((track) => Object.freeze({ ...track })));
		this.update({
			queue,
			currentIndex: index,
			durationSeconds: tracks[index].durationSeconds,
			positionSeconds: Number.isFinite(positionSeconds)
				? Math.max(0, Math.min(positionSeconds, tracks[index].durationSeconds))
				: 0,
			isPlaying: false,
			isLoading: false,
			error: null
		});
	}

	async select(index: number): Promise<void> {
		const track = this.state.queue[index];

		if (this.isDisposed || !track) {
			return;
		}

		this.cancelPending();
		this.audio.pause();
		this.audio.removeAttribute('src');
		this.audio.load();
		this.listens.begin(null);
		this.request = new AbortController();
		const generation = this.generation;
		let failure: 'stream' | 'playback' = 'stream';
		this.update({
			currentIndex: index,
			isLoading: true,
			isPlaying: false,
			positionSeconds: 0,
			durationSeconds: track.durationSeconds,
			error: null
		});

		try {
			const response = await this.fetcher(`/api/tracks/${encodeURIComponent(track.id)}/stream`, {
				signal: this.request.signal,
				cache: 'no-store'
			});

			if (!response.ok) {
				throw new Error('Stream request failed.');
			}

			const stream = parseTrackStream(await response.json());

			if (generation !== this.generation) {
				return;
			}

			this.audio.src = createStreamUrl(stream);
			this.listens.begin(stream.listenId ?? null);
			failure = 'playback';
			await this.audio.play();

			if (generation === this.generation) {
				this.update({ isLoading: false });
			}
		} catch {
			if (generation === this.generation) {
				this.listens.interrupt();
				this.update({ isLoading: false, isPlaying: false, error: failure });
			}
		}
	}

	pause(): void {
		this.cancelPending();
		this.audio.pause();
		this.update({ isLoading: false, isPlaying: false });
	}

	async resume(): Promise<void> {
		if (this.isDisposed || this.state.currentIndex < 0) {
			return;
		}

		if (!this.audio.src || this.state.error) {
			await this.select(this.state.currentIndex);
			return;
		}

		const generation = this.generation;

		try {
			await this.audio.play();
		} catch {
			if (generation === this.generation) {
				this.update({ isPlaying: false, error: 'playback' });
			}
		}
	}

	async next(): Promise<void> {
		const { queue, currentIndex, isShuffling } = this.state;
		if (this.priorityNextCount > 0 && currentIndex + 1 < queue.length) {
			this.priorityNextCount -= 1;
			await this.select(currentIndex + 1);
			return;
		}

		if (isShuffling && queue.length > 1) {
			const offset = 1 + Math.floor(this.random() * (queue.length - 1));
			await this.select((currentIndex + offset) % queue.length);
			return;
		}

		if (currentIndex + 1 < queue.length) {
			await this.select(currentIndex + 1);
		} else {
			this.pause();
		}
	}

	async previous(): Promise<void> {
		if (this.state.currentIndex > 0) {
			await this.select(this.state.currentIndex - 1);
		} else {
			this.seek(0);
		}
	}

	seek(positionSeconds: number): void {
		if (this.isDisposed || !Number.isFinite(positionSeconds) || this.state.currentIndex < 0) {
			return;
		}

		const position = Math.max(0, Math.min(positionSeconds, this.state.durationSeconds));
		this.listens.interrupt();
		this.audio.currentTime = position;
		this.update({ positionSeconds: position });
	}

	setVolume(volume: number): void {
		if (this.isDisposed || !Number.isFinite(volume)) {
			return;
		}

		const normalizedVolume = Math.max(0, Math.min(volume, 1));
		this.audio.volume = normalizedVolume;
		this.update({ volume: normalizedVolume });
	}

	setMuted(isMuted: boolean): void {
		if (!this.isDisposed) {
			this.audio.muted = isMuted;
			this.update({ isMuted });
		}
	}

	setRepeat(isRepeating: boolean): void {
		this.update({ isRepeating });
	}

	setShuffle(isShuffling: boolean): void {
		this.update({ isShuffling });
	}

	flushListening(): Promise<boolean> {
		return this.listens.flush();
	}

	async dispose(): Promise<boolean> {
		this.cancelPending();
		this.audio.pause();
		this.isDisposed = true;

		for (const [event, listener] of this.listeners) {
			this.audio.removeEventListener(event, listener);
		}

		this.audio.removeAttribute('src');
		this.audio.load();
		this.subscribers.clear();
		this.listens.begin(null);

		return this.listens.flush();
	}

	private cancelPending(): void {
		this.generation += 1;
		this.request?.abort();
		this.request = null;
	}

	private listen(event: string, handler: () => void): void {
		this.listeners.set(event, handler);
		this.audio.addEventListener(event, handler);
	}

	private update(changes: Partial<PlaybackState>): void {
		if (this.isDisposed) {
			return;
		}

		this.state = Object.freeze({ ...this.state, ...changes });

		for (const callback of this.subscribers) {
			callback(this.state);
		}
	}
}
