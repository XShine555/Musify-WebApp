import { describe, expect, it } from 'vitest';

import {
	createPlaylistMutationState,
	PlaylistMutationCoordinator
} from '#lib/playlists/mutations.svelte.ts';

describe('playlist mutations across entry points', () => {
	it('rejects duplicate deletion attempts from a second consumer until acknowledgement', () => {
		const state = createPlaylistMutationState();
		const detail = new PlaylistMutationCoordinator(state);
		const menu = new PlaylistMutationCoordinator(state);

		expect(detail.begin('delete', 'playlist-a')).toBe(true);
		expect(menu.begin('delete', 'playlist-a')).toBe(false);
		expect(menu.status('delete', 'playlist-a')).toBe('pending');

		detail.complete('delete', 'playlist-a');

		expect(menu.isLocked('delete', 'playlist-a')).toBe(false);
		expect(menu.begin('delete', 'playlist-a')).toBe(true);
	});

	it('retains uncertain deletion when a menu or detail view is recreated', () => {
		const state = createPlaylistMutationState();
		const original = new PlaylistMutationCoordinator(state);
		original.begin('delete', 'playlist-a');
		original.markUncertain('delete', 'playlist-a');

		const reopened = new PlaylistMutationCoordinator(state);

		expect(reopened.begin('delete', 'playlist-a')).toBe(false);
		expect(reopened.hasUncertainOperationLock('delete', 'playlist-a')).toBe(true);
		expect(reopened.begin('delete', 'playlist-b')).toBe(true);
	});

	it('keeps membership uncertainty scoped to its playlist and track across consumers', () => {
		const state = createPlaylistMutationState();
		const detail = new PlaylistMutationCoordinator(state);
		const menu = new PlaylistMutationCoordinator(state);
		detail.begin('remove', 'playlist-a', 'track-a');
		detail.markUncertain('remove', 'playlist-a', 'track-a');

		expect(menu.begin('remove', 'playlist-a', 'track-a')).toBe(false);
		expect(menu.hasOperationLock('remove', 'playlist-a')).toBe(true);
		expect(menu.hasUncertainOperationLock('remove', 'playlist-a')).toBe(true);
		expect(menu.hasOperationLock('remove', 'playlist-b')).toBe(false);
		expect(menu.begin('remove', 'playlist-b', 'track-a')).toBe(true);
	});

	it('keeps layout instances isolated even when their playlist IDs match', () => {
		const first = new PlaylistMutationCoordinator(createPlaylistMutationState());
		const second = new PlaylistMutationCoordinator(createPlaylistMutationState());
		first.begin('delete', 'playlist-a');
		first.markUncertain('delete', 'playlist-a');

		expect(second.begin('delete', 'playlist-a')).toBe(true);
		expect(first.status('delete', 'playlist-a')).toBe('uncertain');
		expect(second.status('delete', 'playlist-a')).toBe('pending');
	});
});
