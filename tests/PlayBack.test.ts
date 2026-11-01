import { describe, expect, it } from 'vitest';

import { createStreamUrl, parseTrackStream } from '../src/lib/data/playback';
import { PlaybackController, type PlaybackState } from '../src/lib/player/controller';
import { ListenTracker } from '../src/lib/player/listen-tracker';

class TestAudio extends EventTarget {
	src = '';
	currentTime = 0;
	duration = 120;
	volume = 1;
	muted = false;
	paused = true;
	rejectPlay = false;

	async play(): Promise<void> {
		if (this.rejectPlay) {
			throw new Error('Playback denied.');
		}

		this.paused = false;
		this.dispatchEvent(new Event('play'));
	}

	pause(): void {
		this.paused = true;
		this.dispatchEvent(new Event('pause'));
	}

	load(): void {
		this.currentTime = 0;
	}

	removeAttribute(): void {
		this.src = '';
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

function observe(player: PlaybackController): () => PlaybackState {
	let latest: PlaybackState;
	player.subscribe((state) => {
		latest = state;
	});

	return () => latest;
}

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
		const audio = new TestAudio();
		let requests = 0;
		const player = new PlaybackController(audio, async () => {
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
		const audio = new TestAudio();
		const player = new PlaybackController(audio, async (input) => {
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
		const audio = new TestAudio();
		const player = new PlaybackController(audio, async () => streamResponse());
		const other = new PlaybackController(new TestAudio(), async () => streamResponse());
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
		const audio = new TestAudio();
		const player = new PlaybackController(audio, async (_input, options) => {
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

	it('stops at the end of the queue and requests a fresh stream when repeating', async () => {
		const requested: string[] = [];
		const audio = new TestAudio();
		const player = new PlaybackController(audio, async (input) => {
			requested.push(String(input));
			return streamResponse();
		});
		const state = observe(player);
		await player.playQueue(tracks, 1);
		await player.next();
		expect(state().isPlaying).toBe(false);
		expect(requested).toHaveLength(1);

		player.setRepeat(true);
		audio.dispatchEvent(new Event('ended'));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(requested).toHaveLength(2);
		expect(state().currentIndex).toBe(1);
		await player.dispose();
	});

	it('exposes playback failures and releases listeners and pending requests on disposal', async () => {
		const audio = new TestAudio();
		audio.rejectPlay = true;
		const player = new PlaybackController(audio, async () => streamResponse());
		const state = observe(player);
		await player.playQueue(tracks);
		expect(state().error).toBe('playback');
		expect(state().isLoading).toBe(false);

		await player.dispose();
		const disposedState = state();
		audio.dispatchEvent(new Event('play'));
		await player.select(1);
		expect(state()).toBe(disposedState);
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
