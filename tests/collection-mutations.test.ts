import { describe, expect, it } from 'vitest';

import { createMutationState, MutationCoordinator } from '#lib/collections/mutations.svelte.ts';

describe('playlist mutations across entry points', () => {
	it('rejects duplicate deletion attempts from a second consumer until acknowledgement', () => {
		const state = createMutationState();
		const detail = new MutationCoordinator(state);
		const menu = new MutationCoordinator(state);

		expect(detail.begin('delete', 'playlist-a')).toBe(true);
		expect(menu.begin('delete', 'playlist-a')).toBe(false);
		expect(menu.status('delete', 'playlist-a')).toBe('pending');

		detail.complete('delete', 'playlist-a');

		expect(menu.isLocked('delete', 'playlist-a')).toBe(false);
		expect(menu.begin('delete', 'playlist-a')).toBe(true);
	});

	it('retains uncertain deletion when a menu or detail view is recreated', () => {
		const state = createMutationState();
		const original = new MutationCoordinator(state);
		original.begin('delete', 'playlist-a');
		original.markUncertain('delete', 'playlist-a');

		const reopened = new MutationCoordinator(state);

		expect(reopened.begin('delete', 'playlist-a')).toBe(false);
		expect(reopened.hasUncertainOperationLock('delete', 'playlist-a')).toBe(true);
		expect(reopened.begin('delete', 'playlist-b')).toBe(true);
	});

	it('keeps membership uncertainty scoped to its playlist and track across consumers', () => {
		const state = createMutationState();
		const detail = new MutationCoordinator(state);
		const menu = new MutationCoordinator(state);
		detail.begin('remove', 'playlist-a', 'track-a');
		detail.markUncertain('remove', 'playlist-a', 'track-a');

		expect(menu.begin('remove', 'playlist-a', 'track-a')).toBe(false);
		expect(menu.hasOperationLock('remove', 'playlist-a')).toBe(true);
		expect(menu.hasUncertainOperationLock('remove', 'playlist-a')).toBe(true);
		expect(menu.hasOperationLock('remove', 'playlist-b')).toBe(false);
		expect(menu.begin('remove', 'playlist-b', 'track-a')).toBe(true);
	});

	it('releases a removed song for every consumer once its removal is confirmed', () => {
		const state = createMutationState();
		const detail = new MutationCoordinator(state);
		const menu = new MutationCoordinator(state);
		detail.begin('remove', 'playlist-a', 'track-a');
		detail.markUncertain('remove', 'playlist-a', 'track-a');

		detail.complete('remove', 'playlist-a', 'track-a');

		expect(menu.hasOperationLock('remove', 'playlist-a')).toBe(false);
		expect(menu.begin('remove', 'playlist-a', 'track-a')).toBe(true);
	});

	it('keeps layout instances isolated even when their playlist IDs match', () => {
		const first = new MutationCoordinator(createMutationState());
		const second = new MutationCoordinator(createMutationState());
		first.begin('delete', 'playlist-a');
		first.markUncertain('delete', 'playlist-a');

		expect(second.begin('delete', 'playlist-a')).toBe(true);
		expect(first.status('delete', 'playlist-a')).toBe('uncertain');
		expect(second.status('delete', 'playlist-a')).toBe('pending');
	});
});
