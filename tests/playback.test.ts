import { describe, expect, it, vi } from 'vitest';

import { createStreamUrl, parseTrackStream } from '#lib/data/playback';
import type { PlaybackController } from '#lib/player/controller.svelte.ts';
import { type PlaybackState } from '#lib/player/controller.svelte.ts';
import { AnonymousPlaybackController } from '#lib/player/anonymous-playback-controller';
import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';
import type { CatalogTrack } from '#lib/types/music';
import { ListenTracker } from '#lib/player/listen-tracker';
import { RemotePlaybackController } from '#lib/player/remote-playback-controller';
import type { QueueSnapshot } from '#lib/player/remote-queue';
import {
	AudioDouble,
	createQueueSnapshot,
	EventSourceDouble
} from '#tests/support/playback-doubles';

// Exercise native audio lifecycle without implementing a second queue policy.
class TestPlaybackController extends PreviewPlaybackController {
	override async playQueue(tracks: readonly CatalogTrack[], index = 0): Promise<void> {
		this.prepareQueue(tracks, index);
		await this.select(index);
	}

	override async select(index: number): Promise<void> {
		await this.playEntry(index);
	}
}

const tracks = [
	{ id: 'first', title: 'First', artist: 'Artist', durationSeconds: 120 },
	{ id: 'second', title: 'Second', artist: 'Artist', durationSeconds: 180 }
];

function streamResponse(ticket = 'short-lived-ticket', listenId: string | null = null): Response {
	return Response.json({
		manifestUrl: 'https://media.example/audio.m4a?quality=high',
		ticket,
		expiresInSeconds: 3600,
		listenId
	});
}

function observe(player: PlaybackController): () => PlaybackState & { positionSeconds: number } {
	return () => ({ ...player.state, positionSeconds: player.positionSeconds });
}

describe('Remote playback ownership', () => {
	it('restores without audio, claims unassigned playback and pauses when another tab takes over', async () => {
		vi.stubGlobal('EventSource', EventSourceDouble);

		const audio = new AudioDouble();
		const operations: string[] = [];
		let activeDeviceId = 'previous-device';
		let streamRequests = 0;
		const track = { ...tracks[0], artistUserId: '1' };
		const initial: QueueSnapshot = {
			...createQueueSnapshot(1, {
				items: ['first-entry', 'second-entry'].map((id, index) => ({
					id,
					trackId: track.id,
					sourceItemId: null,
					originalOrder: index,
					origin: 'Selection',
					isPriority: false,
					section: 'Context'
				})),
				currentEntryId: 'second-entry',
				positionSeconds: 35,
				isPlaying: true
			}),
			tracks: [track]
		};
		const player = new RemotePlaybackController(audio, async (input, init) => {
			if (String(input).endsWith('/stream')) {
				streamRequests++;

				return streamResponse();
			}

			if (!init?.body) {
				return Response.json(initial);
			}

			const command = JSON.parse(String(init.body));
			operations.push(command.operation.type);
			activeDeviceId = command.deviceId;

			return Response.json({
				...initial,
				version: Number(command.expectedVersion) + 1,
				state: {
					...initial.state,
					activeDeviceId: command.deviceId,
					isPlaying: command.operation.type === 'SetPlaying'
				}
			});
		});
		const state = observe(player);

		try {
			await vi.waitFor(() => expect(EventSourceDouble.opened).toHaveLength(1));
			expect(state().currentIndex).toBe(1);
			expect(state().positionSeconds).toBe(35);
			expect(audio.paused).toBe(true);

			await player.resume();
			await vi.waitFor(() => expect(audio.paused).toBe(false));
			expect(operations).toEqual(['TakeOver', 'SetPlaying']);
			expect(audio.currentTime).toBe(35);

			audio.currentTime = 40;
			EventSourceDouble.latest.emit({
				...initial,
				version: 4,
				state: { ...initial.state, activeDeviceId, shuffle: true }
			});
			await vi.waitFor(() => expect(state().isShuffling).toBe(true));
			expect(streamRequests).toBe(1);
			expect(audio.currentTime).toBe(40);

			EventSourceDouble.latest.emit({
				...initial,
				version: 5,
				state: { ...initial.state, activeDeviceId: 'other-tab', isPlaying: false }
			});
			await vi.waitFor(() => expect(audio.paused).toBe(true));
			expect(state().currentIndex).toBe(1);
		} finally {
			await player.dispose();
			EventSourceDouble.reset();
			vi.unstubAllGlobals();
		}
	});
});

describe('Playback stream contract', () => {
	it('preserves existing query parameters and safely encodes the stream ticket', async () => {
		const stream = parseTrackStream(await streamResponse('ticket+/=&').json());
		const url = new URL(createStreamUrl(stream));

		expect(url.searchParams.get('quality')).toBe('high');
		expect(url.searchParams.get('t')).toBe('ticket+/=&');
	});

	it('rejects non-media protocols, embedded credentials, and invalid expiration', async () => {
		const stream = await streamResponse().json();

		for (const manifestUrl of ['javascript:alert(1)', 'https://user:secret@media.example/audio']) {
			expect(() => parseTrackStream({ ...stream, manifestUrl })).toThrow();
		}

		expect(() => parseTrackStream({ ...stream, expiresInSeconds: 0 })).toThrow();
		expect(() => parseTrackStream({ ...stream, ticket: '' })).toThrow();
	});
});

describe('Playback controller ownership and lifecycle', () => {
	it('prepares a display queue without requesting tickets or starting audio', async () => {
		const audio = new AudioDouble();
		let requests = 0;
		const player = new TestPlaybackController(audio, async () => {
			requests += 1;

			return streamResponse();
		});
		const state = observe(player);
		player.prepareQueue(tracks, 1, 84);

		expect(state().currentIndex).toBe(1);
		expect(state().positionSeconds).toBe(84);
		expect(state().isPlaying).toBe(false);
		expect(audio.src).toBe('');
		expect(requests).toBe(0);
		await player.dispose();
	});
	it('ignores a late response after a newer selection, even if fetch ignores cancellation', async () => {
		let completeFirst: (response: Response) => void = () => {};

		const audio = new AudioDouble();
		const player = new TestPlaybackController(audio, async (input) => {
			if (String(input).includes('/first/')) {
				return new Promise<Response>((resolve) => {
					completeFirst = resolve;
				});
			}

			return streamResponse('second-ticket');
		});
		const state = observe(player);
		const firstSelection = player.playQueue(tracks);
		await player.select(1);
		completeFirst(streamResponse('first-ticket'));
		await firstSelection;

		expect(state().currentIndex).toBe(1);
		expect(new URL(audio.src).searchParams.get('t')).toBe('second-ticket');
		expect(state().isPlaying).toBe(true);
		expect(state().error).toBeNull();
		await player.dispose();
	});

	it('keeps instances independent and bounds media controls without mutating input tracks', async () => {
		const audio = new AudioDouble();
		const player = new TestPlaybackController(audio, async () => streamResponse());
		const other = new TestPlaybackController(new AudioDouble(), async () => streamResponse());
		const state = observe(player);
		const otherState = observe(other);
		await player.playQueue(tracks);
		player.seek(999);
		player.setVolume(-1);
		player.setMuted(true);

		expect(audio.currentTime).toBe(120);
		expect(audio.volume).toBe(0);
		expect(audio.muted).toBe(true);
		expect(otherState().currentIndex).toBe(-1);
		expect(state().queue).not.toBe(tracks);
		expect(Object.isFrozen(tracks[0])).toBe(false);
		await Promise.all([player.dispose(), other.dispose()]);
	});

	it('does not start audio when a pending selection finishes after disposal', async () => {
		let completeRequest: (response: Response) => void = () => {};

		let requestSignal: AbortSignal | null | undefined;
		const audio = new AudioDouble();
		const player = new TestPlaybackController(audio, async (_input, options) => {
			requestSignal = options?.signal;

			return new Promise<Response>((resolve) => {
				completeRequest = resolve;
			});
		});
		const selection = player.playQueue(tracks);
		await player.dispose();
		completeRequest(streamResponse());
		await selection;

		expect(requestSignal?.aborted).toBe(true);
		expect(audio.paused).toBe(true);
		expect(audio.src).toBe('');
	});

	it('shows the chosen song in the demo without sound, streams or queue commands', async () => {
		const audio = new AudioDouble();
		const fetcher = vi.fn(async () => streamResponse());
		const player = new PreviewPlaybackController(audio, fetcher);

		await player.playContext({ type: 'Favorites' }, tracks, 1);
		await player.resume();
		player.playNext(tracks);
		player.addToQueue(tracks);

		expect(player.state).toMatchObject({ currentIndex: 1, isPlaying: false });
		expect(player.state.currentTrack?.id).toBe('second');

		await player.next();
		await player.seek(42);

		expect(player.state.currentTrack?.id).toBe('first');
		expect(player.positionSeconds).toBe(42);
		expect(fetcher).not.toHaveBeenCalled();
		expect(audio.src).toBe('');
		expect(audio.paused).toBe(true);
		await player.dispose();
	});

	it('requests a new stream after the source fails and continues where the song stopped', async () => {
		const audio = new AudioDouble();
		let requestCount = 0;
		const player = new AnonymousPlaybackController(audio, async () =>
			streamResponse(`ticket-${++requestCount}`)
		);
		await player.playQueue(tracks);
		audio.playUntil(40);
		audio.fail();

		expect(player.state).toMatchObject({ error: 'audio', isPlaying: false });
		expect(player.positionSeconds).toBe(40);

		await player.resume();

		expect(new URL(audio.src).searchParams.get('t')).toBe('ticket-2');
		expect(audio.currentTime).toBe(40);
		expect(player.state).toMatchObject({ error: null, isPlaying: true });
		await player.dispose();
	});

	it('exposes playback failures and releases listeners and pending requests on disposal', async () => {
		const audio = new AudioDouble();
		audio.rejectPlay = true;
		const player = new TestPlaybackController(audio, async () => streamResponse());
		const state = observe(player);
		await player.playQueue(tracks);
		expect(state().error).toBe('playback');
		expect(state().isLoading).toBe(false);

		await player.dispose();
		const disposedState = player.state;
		audio.dispatchEvent(new Event('play'));
		await player.select(1);
		expect(player.state).toBe(disposedState);
		expect(audio.src).toBe('');
	});
});

describe('Listening progress', () => {
	it('counts continuous playback, excludes seeks and pauses, and retries failed cumulative reports', async () => {
		const reports: { url: string; playedSeconds: number }[] = [];
		let canReport = false;
		const tracker = new ListenTracker(async (input, options) => {
			reports.push({
				url: String(input),
				playedSeconds: JSON.parse(String(options?.body)).playedSeconds
			});

			return new Response(null, { status: canReport ? 204 : 503 });
		});
		tracker.begin('listen-one');
		tracker.resync(0);
		tracker.tick(1);
		tracker.tick(2);
		tracker.interrupt();
		tracker.tick(60);
		tracker.tick(61);
		expect(await tracker.flush()).toBe(false);

		canReport = true;
		expect(await tracker.flush()).toBe(true);
		expect(reports.map((report) => report.playedSeconds)).toEqual([3, 3]);
		tracker.begin('listen-two');
		tracker.resync(0);
		tracker.tick(1);
		await tracker.flush();
		expect(reports.at(-1)).toEqual({ url: '/api/listens/listen-two/progress', playedSeconds: 1 });
	});
});

describe('Anonymous playback', () => {
	it('plays only the selected track with an empty queue and no private requests', async () => {
		const audio = new AudioDouble();
		const fetcher = vi.fn<typeof fetch>(async () =>
			streamResponse('preview-ticket', 'must-not-be-reported')
		);
		const player = new AnonymousPlaybackController(audio, fetcher);
		const state = observe(player);
		await player.playQueue(tracks, 1);
		expect(state().currentTrack?.id).toBe('second');
		expect(state().queue).toEqual([]);
		expect(state().entryIds).toEqual([]);
		expect(state().currentIndex).toBe(-1);
		player.playNext(tracks);
		player.addToQueue(tracks);
		player.prepareQueue(tracks);
		await player.next();
		await player.previous();
		player.setRepeat(true);
		player.setShuffle(true);
		player.pause();
		await player.resume();
		expect(state().isPlaying).toBe(true);
		audio.currentTime = 5;
		audio.dispatchEvent(new Event('timeupdate'));
		await player.flushListening();
		expect(fetcher).toHaveBeenCalledTimes(1);
		expect(fetcher.mock.calls[0][0]).toBe('/api/tracks/second/stream');
		audio.dispatchEvent(new Event('ended'));
		expect(state().isPlaying).toBe(false);
		expect(state().queue).toEqual([]);
		expect(state().isRepeating).toBe(false);
		await player.playQueue(tracks);
		expect(state().currentTrack?.id).toBe('first');
		expect(state().queue).toEqual([]);
		await player.dispose();
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it('stops at the server preview duration and clamps seeking without advancing', async () => {
		const audio = new AudioDouble();
		const fetcher = vi.fn(async () =>
			Response.json({
				manifestUrl: 'https://media.example/audio.m4a',
				ticket: 'preview',
				expiresInSeconds: 60,
				listenId: null,
				previewDurationSeconds: 20
			})
		);
		const player = new AnonymousPlaybackController(audio, fetcher);
		const state = observe(player);
		await player.playQueue(tracks);
		audio.dispatchEvent(new Event('durationchange'));
		expect(state().durationSeconds).toBe(20);
		player.seek(100);
		expect(audio.currentTime).toBe(20);
		audio.currentTime = 21;
		audio.dispatchEvent(new Event('timeupdate'));
		expect(audio.paused).toBe(true);
		expect(state().positionSeconds).toBe(20);
		expect(state().queue).toEqual([]);
		expect(fetcher).toHaveBeenCalledTimes(1);
		await player.dispose();
	});
});
