import { createStreamUrl, parseTrackStream } from '#lib/data/playback';
import type { QueueContextSummary, QueueSection } from '#lib/data/queue';
import type { QueueContext } from '#lib/player/remote-queue';
import type { CatalogTrack, PlaybackDevice } from '#lib/types/music';
import { clampVolume } from '#lib/player/audio-preferences';
import { ListenTracker } from '#lib/player/listen-tracker';

export type PlaybackAudio = Pick<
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

/** How far one arrow key press moves the playback position. */
export const SEEK_KEYBOARD_STEP_SECONDS = 5;

type PlaybackError = 'stream' | 'audio' | 'playback';

/** Everything the player shows except the live position, which `positionSeconds` publishes apart. */
export interface PlaybackState {
	currentTrack: CatalogTrack | null;
	queue: readonly CatalogTrack[];
	entryIds: readonly string[];
	/** The section of each queue entry, in queue order. */
	sections: readonly QueueSection[];
	context: QueueContextSummary | null;
	isAutoplayEnabled: boolean;
	currentIndex: number;
	isPlaying: boolean;
	isLoading: boolean;
	durationSeconds: number;
	volume: number;
	isMuted: boolean;
	isRepeating: boolean;
	isShuffling: boolean;
	error: PlaybackError | null;
	devices: readonly PlaybackDevice[];
	activeDeviceId: string | null;
	thisDeviceId: string | null;
}

export abstract class PlaybackController {
	#state = $state.raw<PlaybackState>({
		currentTrack: null,
		queue: [],
		entryIds: [],
		sections: [],
		context: null,
		isAutoplayEnabled: true,
		currentIndex: -1,
		isPlaying: false,
		isLoading: false,
		durationSeconds: 0,
		volume: 1,
		isMuted: false,
		isRepeating: false,
		isShuffling: false,
		error: null,
		devices: [],
		activeDeviceId: null,
		thisDeviceId: null
	});
	// The position changes several times per second. On its own it does not make every reader of the
	// state (queues, song lists, buttons) run again on each audio tick.
	#positionSeconds = $state(0);
	private listeners = new Map<string, EventListener>();
	private request: AbortController | null = null;
	private generation = 0;
	private isDisposed = false;
	private listens: ListenTracker;
	private previewDurationSeconds: number | null = null;

	constructor(
		private audio: PlaybackAudio,
		private fetcher: typeof fetch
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
			// Dropping the source rewinds the element, which says nothing about the song.
			if (!this.audio.src) {
				return;
			}

			if (!this.audio.paused) {
				this.listens.tick(this.audio.currentTime);
			}

			if (
				this.previewDurationSeconds !== null &&
				this.audio.currentTime >= this.previewDurationSeconds
			) {
				this.audio.pause();
				this.audio.currentTime = this.previewDurationSeconds;
			}

			this.update({ positionSeconds: this.audio.currentTime });
		});
		this.listen('durationchange', () => {
			if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
				this.update({
					durationSeconds: Math.min(this.audio.duration, this.previewDurationSeconds ?? Infinity)
				});
			}
		});
		this.listen('seeking', () => this.listens.interrupt());
		this.listen('seeked', () => this.listens.resync(this.audio.currentTime));
		this.listen('error', () => {
			this.listens.interrupt();
			void this.listens.flush();
			// A failed source never plays again: without it, playing requests a new stream.
			this.cancelPending();
			this.audio.removeAttribute('src');
			this.update({ isLoading: false, isPlaying: false, error: 'audio' });
			this.onPlaybackFailed();
		});
		this.listen('ended', () => {
			this.listens.tick(this.audio.currentTime);
			this.listens.begin(null);
			this.update({ isPlaying: false });

			this.onEnded();
		});
	}

	get state(): PlaybackState {
		return this.#state;
	}

	get positionSeconds(): number {
		return this.#positionSeconds;
	}

	protected tracksListening = true;

	/** Whether the controller can produce sound; the demo only displays its songs. */
	readonly playsAudio: boolean = true;

	/** Whether the controller manages a queue the UI can show and edit. */
	readonly supportsQueue: boolean = false;

	protected onEnded(): void {}

	// Called when audio that the session expected to be playing did not start or stopped with an error.
	protected onPlaybackFailed(): void {}

	abstract playQueue(tracks: readonly CatalogTrack[], index?: number): Promise<void>;

	/** Plays one of the shown songs of a collection and continues with the rest of it. */
	abstract playContext(
		context: QueueContext,
		tracks: readonly CatalogTrack[],
		index: number
	): Promise<void>;

	/** Plays a whole collection from its start. Resolves to whether playback was accepted. */
	async playCollection(_context: QueueContext): Promise<boolean> {
		return false;
	}

	/** Adds a whole collection to the queue. Resolves to whether it was accepted. */
	async queueCollection(_context: QueueContext, _placement: 'Next' | 'End'): Promise<boolean> {
		return false;
	}

	// Queue and device operations do nothing until a controller supports them.
	playNext(_tracks: readonly CatalogTrack[]): void {}
	addToQueue(_tracks: readonly CatalogTrack[]): void {}
	async select(_index: number): Promise<void> {}
	async next(): Promise<void> {}
	async previous(): Promise<void> {}
	setRepeat(_isRepeating: boolean): void {}
	setShuffle(_isShuffling: boolean): void {}
	setAutoplay(_isEnabled: boolean): void {}
	clearUpcoming(): void {}
	removeEntry(_entryId: string): void {}
	moveEntry(_entryId: string, _beforeEntryId: string | null): void {}
	async transferPlayback(_deviceId: string): Promise<void> {}

	prepareQueue(tracks: readonly CatalogTrack[], index = 0, positionSeconds = 0): void {
		if (this.isDisposed || !tracks[index]) {
			return;
		}

		this.prepareEntries(tracks, index, positionSeconds);
	}

	protected prepareEntries(
		tracks: readonly CatalogTrack[],
		index: number,
		positionSeconds: number
	): void {
		this.cancelPending();
		this.resetAudio();
		const queue = Object.freeze(tracks.map((track) => Object.freeze({ ...track })));
		this.update({
			queue,
			currentIndex: index,
			durationSeconds: tracks[index]?.durationSeconds ?? 0,
			positionSeconds: Number.isFinite(positionSeconds)
				? Math.max(0, Math.min(positionSeconds, tracks[index]?.durationSeconds ?? 0))
				: 0,
			isPlaying: false,
			isLoading: false,
			error: null
		});
	}

	protected async playEntry(index: number, positionSeconds = 0): Promise<void> {
		const track = this.state.queue[index];
		if (track) {
			await this.playTrack(track, index, positionSeconds);
		}
	}

	protected async playTrack(
		track: CatalogTrack,
		index: number,
		positionSeconds = 0
	): Promise<void> {
		if (this.isDisposed) {
			return;
		}

		this.cancelPending();
		this.resetAudio();
		this.previewDurationSeconds = null;
		this.request = new AbortController();
		const generation = this.generation;
		let failure: Extract<PlaybackError, 'stream' | 'playback'> = 'stream';
		this.update({
			currentIndex: index,
			currentTrack: track,
			isLoading: true,
			isPlaying: false,
			positionSeconds,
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

			this.previewDurationSeconds = stream.previewDurationSeconds ?? null;
			this.update({
				durationSeconds: Math.min(track.durationSeconds, this.previewDurationSeconds ?? Infinity)
			});
			this.audio.src = createStreamUrl(stream);
			if (positionSeconds > 0) {
				this.audio.currentTime = positionSeconds;
			}

			this.listens.begin(this.tracksListening ? (stream.listenId ?? null) : null);
			failure = 'playback';
			await this.audio.play();

			if (generation === this.generation) {
				this.update({ isLoading: false });
			}
		} catch {
			if (generation === this.generation) {
				this.listens.interrupt();
				this.update({ isLoading: false, isPlaying: false, error: failure });
				this.onPlaybackFailed();
			}
		}
	}

	pause(): void {
		this.cancelPending();
		this.audio.pause();
		this.update({ isLoading: false, isPlaying: false });
	}

	async resume(): Promise<void> {
		if (this.isDisposed || !this.state.currentTrack) {
			return;
		}

		if (!this.audio.src || this.state.error) {
			await this.playTrack(this.state.currentTrack, this.state.currentIndex, this.positionSeconds);

			return;
		}

		const generation = this.generation;

		try {
			await this.audio.play();
		} catch {
			if (generation === this.generation) {
				this.update({ isPlaying: false, error: 'playback' });
				this.onPlaybackFailed();
			}
		}
	}

	/** Resolves once the position has been applied. */
	async seek(positionSeconds: number): Promise<void> {
		this.applyPosition(positionSeconds);
	}

	protected applyPosition(positionSeconds: number): void {
		if (this.isDisposed || !Number.isFinite(positionSeconds) || !this.state.currentTrack) {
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

		const normalizedVolume = clampVolume(volume);
		this.audio.volume = normalizedVolume;
		this.update({ volume: normalizedVolume });
	}

	setMuted(isMuted: boolean): void {
		if (!this.isDisposed) {
			this.audio.muted = isMuted;
			this.update({ isMuted });
		}
	}

	flushListening(): Promise<boolean> {
		return this.listens.flush();
	}

	async dispose(): Promise<boolean> {
		this.cancelPending();
		this.resetAudio();
		this.isDisposed = true;

		for (const [event, listener] of this.listeners) {
			this.audio.removeEventListener(event, listener);
		}

		return this.listens.flush();
	}

	/** Stops the audio element, drops its source and ends the current listen. */
	private resetAudio(): void {
		this.audio.pause();
		this.audio.removeAttribute('src');
		this.audio.load();
		this.listens.begin(null);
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

	protected update(changes: Partial<PlaybackState> & { positionSeconds?: number }): void {
		if (this.isDisposed) {
			return;
		}

		const { positionSeconds = this.#positionSeconds, ...stateChanges } = changes;

		this.#positionSeconds = positionSeconds;

		if (
			stateChanges.currentTrack === undefined &&
			(stateChanges.queue !== undefined || stateChanges.currentIndex !== undefined)
		) {
			const { queue = this.#state.queue, currentIndex = this.#state.currentIndex } = stateChanges;
			stateChanges.currentTrack = queue[currentIndex] ?? null;
		}

		if (hasChanges(this.#state, stateChanges)) {
			this.#state = Object.freeze({ ...this.#state, ...stateChanges });
		}
	}
}

function hasChanges(state: PlaybackState, changes: Partial<PlaybackState>): boolean {
	return (Object.keys(changes) as (keyof PlaybackState)[]).some(
		(key) => state[key] !== changes[key]
	);
}
