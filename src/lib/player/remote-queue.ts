import type { components } from '#lib/api/playback-schema';

export type QueueSnapshot = components['schemas']['PlayBackSnapshot'];
export type QueueContext = components['schemas']['PlayBackContext'];
export type QueueStart = components['schemas']['PlayBackStart'];
type Operation = components['schemas']['PlayBackOperation'];
type Command = components['schemas']['PlayBackCommand'];

export class RemoteQueue {
	readonly deviceId = crypto.randomUUID();
	snapshot: QueueSnapshot | null = null;
	private pending: Promise<unknown> = Promise.resolve();
	private events: EventSource | null = null;
	private disposed = false;
	private readonly ready: Promise<void>;

	constructor(
		private fetcher: typeof fetch,
		private apply: (snapshot: QueueSnapshot, restore: boolean, restart: boolean) => Promise<void>,
		private onError: () => void
	) {
		this.ready = this.restore();
	}

	private async restore(): Promise<void> {
		try {
			await this.reload(true);

			if (!this.disposed) {
				this.connectEvents();
			}
		} catch {
			this.onError();
		}
	}

	private connectEvents(): void {
		this.events = new EventSource('/api/playback/events');
		this.events.onmessage = (event) => {
			try {
				const snapshot: QueueSnapshot = JSON.parse(event.data);

				this.pending = this.pending
					.then(() => this.receive(snapshot, false, false))
					.catch(this.onError);
			} catch {
				this.onError();
			}
		};
	}

	private async reload(restore: boolean): Promise<void> {
		const response = await this.fetcher('/api/playback/queue', { cache: 'no-store' });

		if (!response.ok) {
			throw new Error('Could not load the playback queue.');
		}

		await this.receive(await response.json(), restore, false);
	}

	private async receive(
		snapshot: QueueSnapshot,
		restore: boolean,
		restart: boolean
	): Promise<void> {
		if (
			this.disposed ||
			(this.snapshot && Number(snapshot.version) <= Number(this.snapshot.version))
		) {
			return;
		}

		this.snapshot = snapshot;
		await this.apply(snapshot, restore, restart);
	}

	command(operation: Operation): Promise<boolean> {
		const pendingOperation = this.pending
			.then(() => this.executeCommand(operation))
			.catch(() => {
				this.onError();
				return false;
			});

		this.pending = pendingOperation;

		return pendingOperation;
	}

	private async executeCommand(operation: Operation): Promise<boolean> {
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

		const response = await this.sendWithRetry(JSON.stringify(request));

		if (!response.ok) {
			if (response.status === 409) {
				await this.reload(true);
			}

			throw new Error('PlayBack command was rejected.');
		}

		const restart = ['Start', 'Select', 'Next', 'Previous', 'Ended'].some(
			(type) => type === operation.type
		);
		await this.receive(await response.json(), false, restart);

		return true;
	}

	private async sendWithRetry(body: string): Promise<Response> {
		try {
			return await this.send(body);
		} catch {
			// Retry the identical request ID: the server deduplicates committed commands.
			return this.send(body);
		}
	}

	private send(body: string): Promise<Response> {
		return this.fetcher('/api/playback/queue', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body
		});
	}

	dispose(): void {
		this.disposed = true;
		this.events?.close();
	}
}
