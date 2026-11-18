interface ListeningSession {
	id: string;
	playedSeconds: number;
	acknowledgedSeconds: number;
	pending: Promise<boolean> | null;
}

const MAX_TICK_GAP_SECONDS = 2.5;
const FLUSH_INTERVAL_MILLISECONDS = 30_000;

export class ListenTracker {
	private sessions = new Set<ListeningSession>();
	private current: ListeningSession | null = null;
	private previousTime: number | null = null;
	private lastFlushAt = 0;

	constructor(
		private fetcher: typeof fetch,
		private now: () => number = Date.now
	) {}

	begin(listenId: string | null): void {
		void this.flush();
		this.current = listenId
			? { id: listenId, playedSeconds: 0, acknowledgedSeconds: 0, pending: null }
			: null;
		this.previousTime = null;
		this.lastFlushAt = this.now();

		if (this.current) {
			this.sessions.add(this.current);
		}
	}

	interrupt(): void {
		this.previousTime = null;
	}

	resync(positionSeconds: number): void {
		this.previousTime = positionSeconds;
	}

	tick(positionSeconds: number): void {
		if (!this.current || !Number.isFinite(positionSeconds)) {
			return;
		}

		const elapsed = this.previousTime === null ? 0 : positionSeconds - this.previousTime;
		this.previousTime = positionSeconds;

		if (elapsed > 0 && elapsed <= MAX_TICK_GAP_SECONDS) {
			this.current.playedSeconds += elapsed;
		}

		if (this.now() - this.lastFlushAt >= FLUSH_INTERVAL_MILLISECONDS) {
			this.lastFlushAt = this.now();
			void this.flush();
		}
	}

	async flush(): Promise<boolean> {
		const results = await Promise.all([...this.sessions].map((session) => this.send(session)));

		return results.every(Boolean);
	}

	private async send(session: ListeningSession): Promise<boolean> {
		if (session.pending) {
			return session.pending;
		}

		if (session.playedSeconds <= session.acknowledgedSeconds) {
			if (session !== this.current) {
				this.sessions.delete(session);
			}

			return true;
		}

		const playedSeconds = session.playedSeconds;
		session.pending = (async () => {
			try {
				const response = await this.fetcher(
					`/api/listens/${encodeURIComponent(session.id)}/progress`,
					{
						method: 'PUT',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ playedSeconds }),
						keepalive: true
					}
				);

				if (!response.ok) {
					return false;
				}

				session.acknowledgedSeconds = playedSeconds;

				if (session !== this.current && session.playedSeconds === playedSeconds) {
					this.sessions.delete(session);
				}

				return true;
			} catch {
				return false;
			}
		})();

		try {
			return await session.pending;
		} finally {
			session.pending = null;
		}
	}
}
