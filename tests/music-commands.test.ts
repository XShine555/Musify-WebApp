import { describe, expect, it, vi } from 'vitest';

import { MusicCommands } from '#lib/collections/music-commands.svelte.ts';
import type { QueueSection } from '#lib/data/queue';
import { PlaybackSession } from '#lib/player/session.svelte.ts';
import { PreviewPlaybackController } from '#lib/player/preview-playback-controller';
import { PlaylistTrackRemovalFlow } from '#lib/playlists/removal-flow.svelte.ts';

const TRACK = { id: 'track', title: 'Track', artist: 'Artist', durationSeconds: 120 };

function setup() {
	const audio = Object.assign(new EventTarget(), {
		src: '',
		currentTime: 0,
		duration: 0,
		volume: 1,
		muted: false,
		paused: true,
		play: async () => {},
		pause: () => {},
		load: () => {},
		removeAttribute: () => {}
	});
	const controller = new PreviewPlaybackController(audio, fetch);
	const playback = new PlaybackSession();
	playback.controller = controller;
	controller.subscribe((state) => {
		playback.snapshot = state;
	});
	controller.prepareQueue([TRACK, TRACK, TRACK]);

	const commands = new MusicCommands({
		playback,
		request: fetch,
		signal: new AbortController().signal,
		removal: Object.create(PlaylistTrackRemovalFlow.prototype),
		isIllustrative: () => false,
		isSignedIn: () => true,
		playlists: () => [],
		refreshPlaylists: async () => {},
		onSignInRequired: () => {}
	});

	return {
		commands,
		moveEntry: vi.spyOn(controller, 'moveEntry'),
		playNext: vi.spyOn(controller, 'playNext'),
		addToQueue: vi.spyOn(controller, 'addToQueue'),
		playCollection: vi.spyOn(controller, 'playCollection'),
		queueCollection: vi.spyOn(controller, 'queueCollection')
	};
}

function queueRow(queueSection: QueueSection | undefined) {
	return { kind: 'track', track: TRACK, queueEntryId: 'preview-2', queueSection } as const;
}

describe('Queue commands of the music context menu', () => {
	it('moves songs the user added', () => {
		const { commands, moveEntry, playNext, addToQueue } = setup();

		commands.runAction(queueRow('Manual'), 'play-next');
		commands.runAction(queueRow('Manual'), 'queue');

		expect(moveEntry.mock.calls).toEqual([
			['preview-2', 'preview-1'],
			['preview-2', null]
		]);
		expect(playNext).not.toHaveBeenCalled();
		expect(addToQueue).not.toHaveBeenCalled();
	});

	it('adds songs of the context or autoplay to the queue without moving them', () => {
		const { commands, moveEntry, playNext, addToQueue } = setup();

		commands.runAction(queueRow(undefined), 'play-next');
		commands.runAction(queueRow(undefined), 'queue');

		expect(playNext).toHaveBeenCalledWith([TRACK]);
		expect(addToQueue).toHaveBeenCalledWith([TRACK]);
		expect(moveEntry).not.toHaveBeenCalled();
	});

	it('plays and queues playlists by reference', async () => {
		const { commands, playCollection, queueCollection } = setup();
		queueCollection.mockResolvedValue(true);
		const playlist = {
			kind: 'playlist',
			id: 'list',
			name: 'Road trip',
			trackCount: 3,
			isOwned: true
		} as const;

		commands.runAction(playlist, 'play');
		commands.runAction(playlist, 'queue');

		expect(playCollection).toHaveBeenCalledWith({ type: 'Playlist', id: 'list' });
		expect(queueCollection).toHaveBeenCalledWith({ type: 'Playlist', id: 'list' }, 'End');
		await vi.waitFor(() => expect(commands.message).toBe('Added Road trip to the queue.'));
	});

	it('reports an empty playlist without sending it', () => {
		const { commands, queueCollection } = setup();

		commands.runAction(
			{ kind: 'playlist', id: 'list', name: 'Empty', trackCount: 0, isOwned: true },
			'queue'
		);

		expect(commands.message).toBe('Empty has no songs to queue.');
		expect(queueCollection).not.toHaveBeenCalled();
	});
});
