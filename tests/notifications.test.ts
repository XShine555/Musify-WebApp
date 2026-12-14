import { describe, expect, it } from 'vitest';

import {
	describeNotification,
	describeNotificationMeta,
	formatUnreadBadge,
	parseNotificationPage
} from '#lib/data/notifications';
import type { AppNotification } from '#lib/data/notifications';
import { NotificationCenter } from '#lib/notifications/center.svelte.ts';
import { readInvitationTarget, readNotificationId } from '#lib/server/notifications';

const NOW = Date.parse('2026-12-14T12:00:00Z');

const invitation: AppNotification = {
	id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
	type: 'CoAuthorInvitationReceived',
	actorUserId: '7',
	actorName: 'Marco Díaz',
	resourceKind: 'PlayList',
	resourceId: '9b2d6c1a-7f3e-4b8a-9c1d-2e5f8a0b4c6d',
	resourceName: 'Late Night Drive',
	createdAt: '2026-12-14T11:55:00Z',
	readAt: null
};

function createCenter(options: { decisionStatus?: number; items?: AppNotification[] } = {}) {
	const requests: string[] = [];
	const joined: string[] = [];
	const items = options.items ?? [invitation];
	const request: typeof fetch = async (input, init) => {
		const url = String(input);
		requests.push(`${init?.method ?? 'GET'} ${url}`);
		if (url === '/api/notifications/unread-count') {
			return Response.json({ count: 1 });
		}

		if (url.startsWith('/api/notifications?')) {
			return Response.json({ items, pageNumber: 1, hasNextPage: false });
		}

		const status = url.endsWith('/invitations') ? (options.decisionStatus ?? 204) : 204;

		return new Response(null, { status });
	};

	const center = new NotificationCenter({
		request,
		onPlaylistJoined: async () => {
			joined.push('playlist');
		}
	});

	return { center, requests, joined };
}

describe('notification text', () => {
	it('describes the event, its age and the kind of resource', () => {
		expect(describeNotification(invitation)).toBe(
			'Marco Díaz invited you to collaborate on Late Night Drive.'
		);
		expect(describeNotificationMeta(invitation, NOW)).toBe('5 min ago · Playlist');
	});

	it.each([
		['2026-12-14T11:59:30Z', 'Just now · Playlist'],
		['2026-12-14T10:00:00Z', '2 h ago · Playlist'],
		['2026-12-11T12:00:00Z', '3 days ago · Playlist']
	])('formats the age of %s', (createdAt, meta) => {
		expect(describeNotificationMeta({ ...invitation, createdAt }, NOW)).toBe(meta);
	});

	it('caps the badge', () => {
		expect(formatUnreadBadge(100)).toBe('99+');
	});

	it('rejects a page with an unknown notification type', () => {
		const page = { items: [{ ...invitation, type: 'Other' }], pageNumber: 1, hasNextPage: false };

		expect(() => parseNotificationPage(page)).toThrow('Invalid notification page.');
	});
});

describe('notification requests', () => {
	it('rejects ids and invitation targets that are not safe to forward', () => {
		expect(() => readNotificationId('../read-all')).toThrow();
		expect(() =>
			readInvitationTarget({ resourceKind: 'Track', resourceId: '1/accept', decision: 'accept' })
		).toThrow();
	});
});

describe('NotificationCenter', () => {
	it('drops the previous user before the next one is mounted', async () => {
		const { center } = createCenter();
		center.mount(true);
		await center.load();

		center.mount(false);

		expect(center.items).toEqual([]);
		expect(center.unreadCount).toBe(0);
	});

	it('ignores a list that arrives after the identity changed', async () => {
		const { center } = createCenter();
		center.mount(true);
		const pending = center.load();

		center.mount(true);
		await pending;

		expect(center.items).toEqual([]);
		expect(center.isBusy).toBe(false);
	});

	it('accepts a playlist invitation, refreshes playlists and hides the decision', async () => {
		const { center, requests, joined } = createCenter();
		center.mount(true);

		await center.decide(invitation, 'accept');

		expect(requests).toContain('POST /api/notifications/invitations');
		expect(requests).toContain(`POST /api/notifications/${invitation.id}/read`);
		expect(joined).toEqual(['playlist']);
		expect(center.canDecide(invitation)).toBe(false);
	});

	it('explains that a withdrawn invitation is no longer available', async () => {
		const { center, joined } = createCenter({ decisionStatus: 404 });
		center.mount(true);

		await center.decide(invitation, 'accept');

		expect(center.errorMessage).toBe('This invitation is no longer available.');
		expect(joined).toEqual([]);
	});

	it('keeps a failed decision available', async () => {
		const { center } = createCenter({ decisionStatus: 500 });
		center.mount(true);

		await center.decide(invitation, 'reject');

		expect(center.errorMessage).toBe('The notification could not be updated. Try again.');
		expect(center.canDecide(invitation)).toBe(true);
	});

	it('never calls the API from the demo preview', async () => {
		const { center, requests } = createCenter();
		center.showPreview([invitation]);

		await center.load();
		await center.decide(invitation, 'accept');
		await center.markAllRead();

		expect(requests).toEqual([]);
		expect(center.unreadCount).toBe(1);
	});
});
