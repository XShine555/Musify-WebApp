import { afterEach, describe, expect, it, vi } from 'vitest';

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
	controller.prepareQueue([TRACK, TRACK, TRACK]);

	const commands = new MusicCommands({
		playback,
		request: fetch,
		signal: new AbortController().signal,
		removal: Object.create(PlaylistTrackRemovalFlow.prototype),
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

function queueRow(section: QueueSection) {
	return { kind: 'track', track: TRACK, queueEntry: { id: 'preview-2', section } } as const;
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

		commands.runAction(queueRow('Context'), 'play-next');
		commands.runAction(queueRow('Context'), 'queue');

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
			trackCount: 3
		} as const;

		commands.runAction(playlist, 'play');
		commands.runAction(playlist, 'queue');

		expect(playCollection).toHaveBeenCalledWith({ type: 'Playlist', id: 'list' });
		expect(queueCollection).toHaveBeenCalledWith({ type: 'Playlist', id: 'list' }, 'End');
		await vi.waitFor(() => expect(commands.message).toBe('Added Road trip to the queue.'));
	});

	it('reports an empty playlist without sending it', () => {
		const { commands, queueCollection } = setup();

		commands.runAction({ kind: 'playlist', id: 'list', name: 'Empty', trackCount: 0 }, 'queue');

		expect(commands.message).toBe('Empty has no songs to play.');
		expect(queueCollection).not.toHaveBeenCalled();
	});

	it('queues an album by reference, and an empty one not at all', async () => {
		const { commands, queueCollection } = setup();
		queueCollection.mockResolvedValue(true);
		const album = { id: 'album', title: 'Horizon', ownerUserId: '1', artist: '', trackCount: 4 };

		commands.runAction({ kind: 'album', album }, 'play-next');
		await vi.waitFor(() => expect(commands.message).toBe('Added Horizon to play next.'));

		commands.runAction({ kind: 'album', album: { ...album, trackCount: 0 } }, 'queue');

		expect(queueCollection.mock.calls).toEqual([[{ type: 'Album', id: 'album' }, 'Next']]);
		expect(commands.message).toBe('Horizon has no songs to play.');
	});
});

describe('Sharing a playlist', () => {
	const playlist = { id: 'mix', name: 'Night drive' };
	const url = 'https://app.example/playlists/mix';

	afterEach(() => vi.unstubAllGlobals());

	it('offers the link to other apps, and closing their panel is not a failure', async () => {
		const share = vi.fn().mockRejectedValue(new DOMException('Closed', 'AbortError'));
		vi.stubGlobal('navigator', { share });
		const { commands } = setup();

		await commands.sharePlaylist(playlist, url);

		expect(share).toHaveBeenCalledWith({ title: 'Night drive', url });
		expect(commands.message).toBe('');
	});

	it('copies the link where the browser cannot share, and reports a refusal', async () => {
		const writeText = vi
			.fn()
			.mockResolvedValueOnce(undefined)
			.mockRejectedValue(new Error('Denied'));
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		const { commands } = setup();

		await commands.sharePlaylist(playlist, url);
		expect(writeText).toHaveBeenCalledWith(url);
		expect(commands.message).toBe('Copied the link of Night drive.');

		await commands.sharePlaylist(playlist, url);
		expect(commands.message).toBe('Could not share Night drive.');
	});
});
