import { afterEach, expect, it, vi } from 'vitest';
import { PlayBackController, type PlayBackState } from '#lib/player/controller';
import type { QueueSnapshot } from '#lib/player/remote-queue';

// These module-local audio and SSE doubles exercise one controller lifecycle and have no shared role.
class TestAudio extends EventTarget {
	src = '';
	currentTime = 0;
	duration = 120;
	volume = 1;
	muted = false;
	paused = true;
	async play() {
		this.paused = false;
		this.dispatchEvent(new Event('play'));
	}
	pause() {
		this.paused = true;
		this.dispatchEvent(new Event('pause'));
	}
	load() {
		this.currentTime = 0;
	}
	removeAttribute() {
		this.src = '';
	}
}

class TestEvents {
	static latest: TestEvents;
	onmessage: ((event: { data: string }) => void) | null = null;
	constructor() {
		TestEvents.latest = this;
	}
	close() {}
	emit(snapshot: QueueSnapshot) {
		this.onmessage?.({ data: JSON.stringify(snapshot) });
	}
}

const tracks = [
	{ id: 'one', title: 'One', artist: 'Artist', artistUserId: '1', durationSeconds: 120 },
	{ id: 'two', title: 'Two', artist: 'Artist', artistUserId: '1', durationSeconds: 120 }
];

function snapshot(): QueueSnapshot {
	return {
		version: 1,
		state: {
			items: tracks.map((track, index) => ({
				id: `entry-${index}`,
				trackId: track.id,
				sourceItemId: null,
				originalOrder: index,
				origin: 'Selection',
				isPriority: false
			})),
			currentEntryId: 'entry-0',
			activeDeviceId: 'previous-device',
			positionSeconds: 67,
			isPlaying: true,
			shuffle: false,
			repeat: 'Off'
		},
		tracks
	};
}

function stream(ticket: string) {
	return Response.json({
		manifestUrl: 'https://media.example/audio.m4a',
		ticket,
		expiresInSeconds: 3600
	});
}

afterEach(() => vi.unstubAllGlobals());

it('restores the playlist context and follows context changes from another device over SSE', async () => {
	vi.stubGlobal('EventSource', TestEvents);
	const server = snapshot();
	server.state.context = { type: 'Playlist', id: 'playlist-a' };
	const player = new PlayBackController(new TestAudio(), async () => Response.json(server));
	let latest: PlayBackState | null = null;
	player.subscribe((state) => {
		latest = state;
	});
	player.connectQueue();

	try {
		await vi.waitFor(() => expect(latest?.context).toEqual(server.state.context));
		expect(latest?.isPlaying).toBe(false);
		expect(latest?.currentIndex).toBe(0);

		server.version = 2;
		server.state.context = { type: 'Playlist', id: 'playlist-b' };
		TestEvents.latest.emit(server);
		await vi.waitFor(() => expect(latest?.context).toEqual(server.state.context));

		server.version = 3;
		server.state.context = { type: 'Favorites' };
		TestEvents.latest.emit(server);
		await vi.waitFor(() => expect(latest?.context).toEqual({ type: 'Favorites' }));

		server.version = 4;
		delete server.state.context;
		TestEvents.latest.emit(server);
		await vi.waitFor(() => expect(latest?.context).toBeNull());
	} finally {
		await player.dispose();
	}
});

it('restores paused, explicitly takes over on resume, and pauses when another device takes over', async () => {
	vi.stubGlobal('EventSource', TestEvents);
	const audio = new TestAudio();
	const server = snapshot();
	const commands: string[] = [];
	let streams = 0;
	const player = new PlayBackController(audio, async (input, init) => {
		if (String(input).includes('/stream')) {
			streams++;
			return stream('resume');
		}
		if (init?.body) {
			const command = JSON.parse(String(init.body));
			commands.push(command.operation.type);
			if (
				command.expectedVersion !== server.version ||
				(command.operation.type !== 'TakeOver' && command.deviceId !== server.state.activeDeviceId)
			) {
				return new Response(null, { status: 409 });
			}
			server.version = Number(server.version) + 1;
			server.state.activeDeviceId = command.deviceId;
			server.state.isPlaying = command.operation.type === 'Checkpoint';
		}
		return Response.json(server);
	});
	let latest: PlayBackState | null = null;
	player.subscribe((state) => {
		latest = state;
	});
	player.connectQueue();
	try {
		await vi.waitFor(() => expect(latest?.positionSeconds).toBe(67));
		expect(audio.paused).toBe(true);
		expect(streams).toBe(0);
		await player.resume();
		await vi.waitFor(() => expect(audio.paused).toBe(false));
		expect(commands).toEqual(['TakeOver', 'Checkpoint']);
		expect(audio.currentTime).toBe(67);
		server.version = Number(server.version) + 1;
		server.state.activeDeviceId = 'other-device';
		TestEvents.latest.emit(server);
		await vi.waitFor(() => expect(audio.paused).toBe(true));
	} finally {
		await player.dispose();
	}
});

it('can advance while an older stream request is pending and ignores the late ticket', async () => {
	vi.stubGlobal('EventSource', TestEvents);
	const audio = new TestAudio();
	const server = snapshot();
	let completeFirst: (response: Response) => void = () => {};
	const player = new PlayBackController(audio, async (input, init) => {
		if (String(input).includes('/one/stream'))
			return new Promise<Response>((resolve) => {
				completeFirst = resolve;
			});
		if (String(input).includes('/two/stream')) return stream('second');
		if (init?.body) {
			const command = JSON.parse(String(init.body));
			server.version = Number(server.version) + 1;
			server.state.activeDeviceId = command.deviceId;
			server.state.isPlaying = true;
			server.state.positionSeconds = 0;
			if (command.operation.type === 'Next') server.state.currentEntryId = 'entry-1';
		}
		return Response.json(server);
	});
	player.connectQueue();
	try {
		await player.playQueue(tracks);
		await player.next();
		await vi.waitFor(() => expect(audio.src).toContain('second'));
		completeFirst(stream('late-first'));
		await Promise.resolve();
		expect(audio.src).toContain('second');
	} finally {
		await player.dispose();
	}
});
