import { afterEach, expect, it, vi } from 'vitest';

const relay = vi.hoisted(() => ({
	handlers: new Map<string, (value: unknown) => void>(),
	start: vi.fn(async () => {}),
	stop: vi.fn(async () => {})
}));
vi.mock('@microsoft/signalr', () => ({
	LogLevel: { Warning: 3 },
	HubConnectionBuilder: class {
		withUrl() {
			return this;
		}
		withAutomaticReconnect() {
			return this;
		}
		configureLogging() {
			return this;
		}
		build() {
			return {
				start: relay.start,
				stop: relay.stop,
				on: (name: string, callback: (value: unknown) => void) =>
					relay.handlers.set(name, callback),
				onclose: () => {}
			};
		}
	}
}));
vi.mock('#lib/server/config', () => ({ getApiBaseUrl: () => 'https://api.example.test' }));
import { GET } from '#routes/api/playback/events/+server.ts';

afterEach(() => {
	relay.handlers.clear();
	vi.clearAllMocks();
});
it('relays pause, seek and repeat snapshots from SignalR into authenticated SSE', async () => {
	const abort = new AbortController();
	const changes = {
		version: 2,
		state: {
			items: [],
			isPlaying: false,
			positionSeconds: 30,
			positionRevision: 2,
			repeat: 'Track',
			shuffle: true
		},
		tracks: []
	};
	const fetcher = vi.fn(async () => Response.json(changes));
	const response = await GET({
		locals: {
			user: { sub: 'user' },
			accessToken: 'private-test-token',
			accessTokenExpiresAt: Date.now() / 1000 + 3600
		},
		request: new Request('https://web.example.test/api/playback/events', { signal: abort.signal }),
		fetch: fetcher
	} as Parameters<typeof GET>[0]);
	const reader = response.body!.getReader();
	const decode = new TextDecoder();
	try {
		expect(response.headers.get('content-type')).toBe('text/event-stream');
		expect(decode.decode((await reader.read()).value)).toContain('retry: 3000');
		relay.handlers.get('QueueSnapshot')?.({ ...changes, version: 1 });
		expect(decode.decode((await reader.read()).value)).toContain('id: 1');
		relay.handlers.get('QueueChanged')?.(2);
		const event = decode.decode((await reader.read()).value);
		expect(event).toContain('id: 2');
		expect(event).toContain('"isPlaying":false');
		expect(event).toContain('"positionRevision":2');
		expect(event).toContain('"repeat":"Track"');
		expect(event).not.toContain('private-test-token');
		expect(fetcher.mock.calls[0][0]).toBe('https://api.example.test/PlayBack/Queue');
	} finally {
		await reader.cancel();
	}
	expect(relay.stop).toHaveBeenCalledOnce();
});
