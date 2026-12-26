import type { QueueSnapshot } from '#lib/player/remote-queue';

/** An audio element that plays nothing and can refuse to play or fail like a real one. */
export class AudioDouble extends EventTarget {
	currentTime = 0;
	duration = 120;
	volume = 1;
	muted = false;
	paused = true;
	/** Refuses to play, as a browser that blocks autoplay does. */
	rejectPlay = false;
	#src = '';
	#hasFailed = false;

	get src(): string {
		return this.#src;
	}

	set src(value: string) {
		this.#src = value;
		this.#hasFailed = false;
	}

	async play(): Promise<void> {
		if (this.rejectPlay) {
			throw new DOMException('Playback denied.', 'NotAllowedError');
		}

		if (this.#hasFailed) {
			throw new DOMException('The source has failed.', 'NotSupportedError');
		}

		this.paused = false;
		this.dispatchEvent(new Event('play'));
	}

	pause(): void {
		this.paused = true;
		this.dispatchEvent(new Event('pause'));
	}

	/** Rewinds the element and, like browsers, announces it shortly after. */
	load(): void {
		if (this.currentTime !== 0) {
			this.currentTime = 0;
			queueMicrotask(() => this.dispatchEvent(new Event('timeupdate')));
		}
	}

	removeAttribute(): void {
		this.#src = '';
	}

	playUntil(positionSeconds: number): void {
		this.currentTime = positionSeconds;
		this.dispatchEvent(new Event('timeupdate'));
	}

	/** Breaks the current source: it never plays again until another one is set. */
	fail(): void {
		this.#hasFailed = true;
		this.dispatchEvent(new Event('error'));
	}
}

type EventListener = (event: { data: string }) => void;

/** The browser end of `/api/playback/events`, fed by the test. */
export class EventSourceDouble {
	static readonly CLOSED = 2;
	/** Every stream opened since the last reset, oldest first. */
	static opened: EventSourceDouble[] = [];
	readyState = 1;
	onopen: (() => void) | null = null;
	onerror: (() => void) | null = null;
	onmessage: EventListener | null = null;
	closed = false;
	private listeners = new Map<string, EventListener[]>();

	constructor(readonly url: string) {
		EventSourceDouble.opened.push(this);
	}

	static get latest(): EventSourceDouble {
		const latest = EventSourceDouble.opened.at(-1);

		if (!latest) {
			throw new Error('No event stream was opened.');
		}

		return latest;
	}

	static get connected(): EventSourceDouble[] {
		return EventSourceDouble.opened.filter((stream) => !stream.closed);
	}

	static reset(): void {
		EventSourceDouble.opened = [];
	}

	addEventListener(type: string, listener: EventListener): void {
		this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
	}

	close(): void {
		this.closed = true;
	}

	emit(snapshot: unknown): void {
		this.emitText(JSON.stringify(snapshot));
	}

	emitText(data: string): void {
		this.onmessage?.({ data });
	}

	emitDevices(data: string): void {
		for (const listener of this.listeners.get('devices') ?? []) {
			listener({ data });
		}
	}

	fail(readyState: number): void {
		this.readyState = readyState;
		this.onerror?.();
	}
}

/** The state of a queue without songs, as the API answers it. */
export function createQueueSnapshot(
	version: number,
	state: Partial<QueueSnapshot['state']> = {}
): QueueSnapshot {
	return {
		version,
		state: {
			items: [],
			currentEntryId: null,
			context: null,
			shuffle: false,
			repeat: 'Off',
			isAutoplayEnabled: true,
			activeDeviceId: null,
			updatedAt: null,
			positionSeconds: 0,
			positionRevision: 0,
			isPlaying: false,
			...state
		},
		tracks: [],
		contextTitle: null
	};
}
