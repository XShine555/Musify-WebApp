import { afterEach, describe, expect, it, vi } from 'vitest';
import { RemoteQueue, type QueueSnapshot } from '#lib/player/remote-queue';

class TestEvents {
	static latest: TestEvents;
	onmessage: ((event: { data: string }) => void) | null = null;
	closed = false;
	constructor() {
		TestEvents.latest = this;
	}
	close() {
		this.closed = true;
	}
	emit(snapshot: QueueSnapshot) {
		this.onmessage?.({ data: JSON.stringify(snapshot) });
	}
}

function snapshot(version: number): QueueSnapshot {
	return { version, state: { items: [], isPlaying: false }, tracks: [] };
}

afterEach(() => vi.unstubAllGlobals());

describe('Server queue synchronization', () => {
	it('advances the command version after a compact checkpoint response', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const requests: { path: string; version: number }[] = [];
		const queue = new RemoteQueue(
			async (input, init) => {
				if (!init?.body) {
					return Response.json(snapshot(4));
				}

				const request = JSON.parse(String(init.body));
				const path = String(input);
				requests.push({ path, version: request.expectedVersion });
				if (path.endsWith('?checkpoint')) {
					return new Response(null, { status: 204 });
				}

				return Response.json(snapshot(6));
			},
			async () => {},
			vi.fn()
		);

		try {
			expect(
				await queue.command({
					type: 'Checkpoint',
					expectedEntryId: 'entry',
					positionSeconds: 25,
					isPlaying: true
				})
			).toBe(true);
			expect(await queue.command({ type: 'Clear' })).toBe(true);
			expect(requests).toEqual([
				{ path: '/api/playback/queue?checkpoint', version: 4 },
				{ path: '/api/playback/queue', version: 5 }
			]);
		} finally {
			queue.dispose();
		}
	});

	it('forwards higher-version context changes over SSE to its application callback', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const initial = snapshot(1);
		initial.state.context = { type: 'Playlist', id: '11111111-1111-4111-8111-111111111111' };
		const applied: QueueSnapshot[] = [];
		const errors = vi.fn();
		const queue = new RemoteQueue(
			async () => Response.json(initial),
			async (value) => {
				applied.push(value);
			},
			errors
		);

		await vi.waitFor(() => expect(queue.snapshot?.state.context).toEqual(initial.state.context));
		const updated = snapshot(2);
		updated.state.context = { type: 'Favorites' };
		TestEvents.latest.emit(updated);
		await vi.waitFor(() => expect(queue.snapshot?.state.context).toEqual(updated.state.context));

		expect(applied.map((item) => item.version)).toEqual([1, 2]);
		expect(errors).not.toHaveBeenCalled();
		queue.dispose();
	});

	it('retries a lost response with the same command ID and version', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		const requests: string[] = [];
		const applied: number[] = [];
		const queue = new RemoteQueue(
			async (_input, init) => {
				if (!init?.body) return Response.json(snapshot(4));
				requests.push(String(init.body));
				if (requests.length === 1) throw new Error('Response lost after commit');
				return Response.json(snapshot(5));
			},
			async (value) => {
				applied.push(Number(value.version));
			},
			vi.fn()
		);
		expect(await queue.command({ type: 'Clear' })).toBe(true);
		expect(requests).toHaveLength(2);
		expect(requests[0]).toBe(requests[1]);
		expect(JSON.parse(requests[0]).expectedVersion).toBe(4);
		expect(applied).toEqual([4, 5]);
		queue.dispose();
		expect(TestEvents.latest.closed).toBe(true);
	});

	it('reloads conflicts without replaying the stale mutation', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		let reads = 0;
		let mutations = 0;
		const errors = vi.fn();
		const queue = new RemoteQueue(
			async (_input, init) => {
				if (!init?.body) {
					const current = snapshot(++reads === 1 ? 2 : 7);
					current.state.currentEntryId = reads === 1 ? 'old-entry' : 'new-entry';
					return Response.json(current);
				}
				mutations++;
				return new Response(null, { status: 409 });
			},
			async () => {},
			errors
		);
		expect(await queue.command({ type: 'Next', expectedEntryId: 'old-entry' })).toBe(false);
		expect(mutations).toBe(1);
		expect(queue.snapshot?.version).toBe(7);
		expect(errors).toHaveBeenCalledOnce();
		queue.dispose();
	});

	it('serializes commands and ignores older or duplicate synchronization events', async () => {
		vi.stubGlobal('EventSource', TestEvents);
		let version = 1;
		const applied: number[] = [];
		const expectedVersions: number[] = [];
		const queue = new RemoteQueue(
			async (_input, init) => {
				if (init?.body) {
					expectedVersions.push(JSON.parse(String(init.body)).expectedVersion);
					version++;
				}
				return Response.json(snapshot(version));
			},
			async (value) => {
				applied.push(Number(value.version));
			},
			vi.fn()
		);
		await Promise.all([
			queue.command({ type: 'Clear' }),
			queue.command({ type: 'Settings', changes: [{ type: 'Shuffle', shuffle: true }] })
		]);
		TestEvents.latest.emit(snapshot(2));
		TestEvents.latest.emit(snapshot(3));
		TestEvents.latest.emit(snapshot(4));
		await vi.waitFor(() => expect(queue.snapshot?.version).toBe(4));
		expect(expectedVersions).toEqual([1, 2]);
		expect(applied).toEqual([1, 2, 3, 4]);
		queue.dispose();
	});
});
