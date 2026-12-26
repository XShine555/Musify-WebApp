import type { components } from '#lib/api/schema';
import { parsePlaybackDevices, parseQueueSnapshot } from '#lib/data/playback';
import { resolveDeviceId } from '#lib/player/device-identity';
import type { PlaybackDevice } from '#lib/types/music';

export type QueueSnapshot = components['schemas']['PlayBackSnapshotResponse'];
export type QueueContext = components['schemas']['PlayBackContextDto'];
export type QueueOperation = components['schemas']['PlayBackOperationRequest'];
type Command = components['schemas']['PlayBackCommandRequest'];

const FIRST_RECONNECT_DELAY_MS = 3_000;
const MAX_RECONNECT_DELAY_MS = 60_000;

/** A snapshot to apply, with why it arrived. */
export type SnapshotChange = {
	snapshot: QueueSnapshot;
	/** The snapshot restores the session after a page load. */
	isRestore: boolean;
	/** The operation made the current entry start over. */
	isRestart: boolean;
	operation?: QueueOperation;
};

type RemoteQueueOptions = {
	fetcher: typeof fetch;
	onSnapshot: (change: SnapshotChange) => void | Promise<void>;
	onError: () => void;
	deviceId?: string;
	onDevices?: (devices: PlaybackDevice[]) => void;
};

export class RemoteQueue {
	readonly deviceId: string;
	snapshot: QueueSnapshot | null = null;
	private pending: Promise<unknown> = Promise.resolve();
	private events: EventSource | null = null;
	private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
	private reconnectDelayMs = FIRST_RECONNECT_DELAY_MS;
	private disposed = false;
	private readonly ready: Promise<void>;
	private readonly fetcher: typeof fetch;
	private readonly onError: () => void;

	constructor(private readonly options: RemoteQueueOptions) {
		this.fetcher = options.fetcher;
		this.onError = options.onError;
		this.deviceId = options.deviceId ?? resolveDeviceId();
		this.ready = this.restore();
	}

	private async restore(): Promise<void> {
		try {
			await this.reload({ isRestore: true });
		} catch {
			this.onError();
		}

		if (!this.disposed) {
			this.connectEvents();
		}
	}

	private connectEvents(): void {
		this.events = new EventSource(
			`/api/playback/events?deviceId=${encodeURIComponent(this.deviceId)}`
		);
		this.events.onopen = () => {
			this.reconnectDelayMs = FIRST_RECONNECT_DELAY_MS;
		};

		this.events.onerror = () => this.reconnectWhenClosed();
		this.events.addEventListener('devices', (event) => {
			let devices: PlaybackDevice[];

			try {
				devices = parsePlaybackDevices(JSON.parse((event as MessageEvent).data));
			} catch {
				// A malformed device list must not disturb playback; the next valid event replaces it.
				return;
			}

			this.options.onDevices?.(devices);
		});
		this.events.onmessage = (event) => {
			try {
				const snapshot = parseQueueSnapshot(JSON.parse(event.data));

				this.pending = this.pending
					.then(() => this.receive({ snapshot, isRestore: false, isRestart: false }))
					.catch(this.onError);
			} catch {
				this.onError();
			}
		};
	}

	// The browser reconnects a dropped stream by itself, but gives up for good when the server answers
	// with an error status, such as a gateway error during a deployment.
	private reconnectWhenClosed(): void {
		if (this.disposed || this.events?.readyState !== EventSource.CLOSED) {
			return;
		}

		clearTimeout(this.reconnectTimer);
		this.reconnectTimer = setTimeout(() => this.connectEvents(), this.reconnectDelayMs);
		this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, MAX_RECONNECT_DELAY_MS);
	}

	private async reload(options: { isRestore: boolean }): Promise<void> {
		const response = await this.fetcher('/api/playback/queue', { cache: 'no-store' });

		if (!response.ok) {
			throw new Error('Could not load the playback queue.');
		}

		await this.receive({
			snapshot: parseQueueSnapshot(await response.json()),
			isRestore: options.isRestore,
			isRestart: false
		});
	}

	private async receive(change: SnapshotChange): Promise<void> {
		const { snapshot } = change;

		if (
			this.disposed ||
			(this.snapshot && Number(snapshot.version) <= Number(this.snapshot.version))
		) {
			return;
		}

		this.snapshot = snapshot;
		await this.options.onSnapshot(change);
	}

	command(operation: QueueOperation): Promise<boolean> {
		const pendingOperation = this.pending
			.then(() => this.executeCommand(operation))
			.catch(() => {
				this.onError();

				return false;
			});

		this.pending = pendingOperation;

		return pendingOperation;
	}

	private async executeCommand(
		operation: QueueOperation,
		options: { canRetryControl: boolean } = { canRetryControl: true }
	): Promise<boolean> {
		await this.ready;

		if (this.disposed) {
			return false;
		}

		const request: Command = {
			operation,
			commandId: crypto.randomUUID(),
			expectedVersion: this.snapshot?.version ?? 0,
			deviceId: this.deviceId
		};

		const endpoint =
			operation.type === 'Checkpoint' && operation.isPlaying
				? '/api/playback/queue?checkpoint'
				: '/api/playback/queue';
		const response = await this.sendWithRetry(endpoint, JSON.stringify(request));

		if (!response.ok) {
			if (response.status === 409) {
				const previous = this.snapshot;
				await this.reload({ isRestore: false });
				const onlyProgressChanged =
					previous &&
					this.snapshot &&
					this.controlState(previous) === this.controlState(this.snapshot);
				const canRetry =
					['SetPlaying', 'Seek', 'Settings'].includes(operation.type) ||
					(onlyProgressChanged && operation.type !== 'Checkpoint' && operation.type !== 'Ended');
				if (options.canRetryControl && canRetry) {
					return this.executeCommand(operation, { canRetryControl: false });
				}
			}

			throw new Error('PlayBack command was rejected.');
		}

		if (response.status === 204 && operation.type === 'Checkpoint' && this.snapshot) {
			this.snapshot = { ...this.snapshot, version: Number(request.expectedVersion) + 1 };

			return true;
		}

		const isRestart = ['Start', 'Select', 'Next', 'Previous', 'Ended'].some(
			(type) => type === operation.type
		);
		await this.receive({
			snapshot: parseQueueSnapshot(await response.json()),
			isRestore: false,
			isRestart,
			operation
		});

		return true;
	}

	private controlState(snapshot: QueueSnapshot): string {
		const { positionSeconds: _position, updatedAt: _updatedAt, ...controls } = snapshot.state;

		return JSON.stringify(controls);
	}

	private async sendWithRetry(endpoint: string, body: string): Promise<Response> {
		try {
			return await this.send(endpoint, body);
		} catch {
			// Retry the identical request ID: the server deduplicates committed commands.
			return this.send(endpoint, body);
		}
	}

	private send(endpoint: string, body: string): Promise<Response> {
		return this.fetcher(endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			keepalive: endpoint.endsWith('?checkpoint'),
			body
		});
	}

	dispose(): void {
		this.disposed = true;
		clearTimeout(this.reconnectTimer);
		this.events?.close();
	}
}
