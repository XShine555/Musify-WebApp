import { error } from '@sveltejs/kit';

import { isRecord, parseCount } from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import { parseUnreadCount, toNotification } from '#lib/data/notifications';
import type {
	InvitationDecision,
	NotificationPage,
	NotificationResourceKind
} from '#lib/data/notifications';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { toUpstreamStatus } from '#lib/server/endpoint';
import { convertItems } from '#lib/server/pagination';

type InvitationTarget = {
	resourceKind: Exclude<NotificationResourceKind, 'Unknown'>;
	resourceId: string;
	decision: InvitationDecision;
};

const PAGE_SIZE = 10;

function requireSuccess(response: Response) {
	if (!response.ok) {
		error(toUpstreamStatus(response.status), 'The notification request failed.');
	}
}

export function readNotificationId(value: string): string {
	if (!isUuid(value)) {
		error(400, 'Invalid notification.');
	}

	return value;
}

export function readInvitationTarget(value: unknown): InvitationTarget {
	const body: Record<string, unknown> = isRecord(value) ? value : {};
	const { resourceKind, resourceId, decision } = body;

	if (
		(resourceKind !== 'Track' && resourceKind !== 'PlayList') ||
		(decision !== 'accept' && decision !== 'reject') ||
		!isUuid(resourceId)
	) {
		error(400, 'Invalid invitation.');
	}

	return { resourceKind, resourceId, decision };
}

export async function loadNotificationPage(
	api: ApiClient,
	pageNumber: number,
	signal: AbortSignal
): Promise<NotificationPage> {
	const page = unwrapApiResponse(
		await api.GET('/notifications', {
			params: { query: { pageNumber, pageSize: PAGE_SIZE } },
			cache: 'no-store',
			signal
		})
	);

	try {
		return {
			items: convertItems(page.items, toNotification),
			pageNumber: parseCount(page.pageNumber),
			hasNextPage: page.hasNextPage
		};
	} catch {
		error(502, 'Musify returned invalid notifications.');
	}
}

export async function loadUnreadCount(api: ApiClient, signal: AbortSignal): Promise<number> {
	const count = unwrapApiResponse(
		await api.GET('/notifications/unread-count', { cache: 'no-store', signal })
	);

	try {
		return parseUnreadCount(count);
	} catch {
		error(502, 'Musify returned invalid notifications.');
	}
}

export async function markNotificationRead(api: ApiClient, notificationId: string) {
	const { response } = await api.POST('/notifications/{notificationId}/read', {
		params: { path: { notificationId } }
	});

	requireSuccess(response);
}

export async function markAllNotificationsRead(api: ApiClient) {
	const { response } = await api.POST('/notifications/read-all');

	requireSuccess(response);
}

async function sendInvitationDecision(api: ApiClient, target: InvitationTarget) {
	const { resourceId, decision } = target;

	if (target.resourceKind === 'Track') {
		const params = { path: { trackId: resourceId } };

		return decision === 'accept'
			? api.POST('/tracks/{trackId}/co-author-invitation/accept', { params })
			: api.POST('/tracks/{trackId}/co-author-invitation/reject', { params });
	}

	const params = { path: { playlistId: resourceId } };

	return decision === 'accept'
		? api.POST('/playlists/{playlistId}/co-author-invitation/accept', { params })
		: api.POST('/playlists/{playlistId}/co-author-invitation/reject', { params });
}

export async function decideInvitation(api: ApiClient, target: InvitationTarget) {
	const { response } = await sendInvitationDecision(api, target);

	requireSuccess(response);
}
