import { error } from '@sveltejs/kit';

import { parseNotificationPage, parseUnreadCount } from '#lib/data/notifications';
import type {
	InvitationDecision,
	NotificationPage,
	NotificationResourceKind
} from '#lib/data/notifications';
import type { createTypedApiClient } from '#lib/server/api-client';
import { unwrapApiResponse } from '#lib/server/api-client';

type ApiClient = ReturnType<typeof createTypedApiClient>;

export type InvitationTarget = {
	resourceKind: Exclude<NotificationResourceKind, 'Unknown'>;
	resourceId: string;
	decision: InvitationDecision;
};

const PAGE_SIZE = 10;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireSuccess(response: Response) {
	if (!response.ok) {
		error(
			response.status >= 400 && response.status <= 599 ? response.status : 502,
			'The notification request failed.'
		);
	}
}

function parseOrFail<T>(parse: (value: unknown) => T, value: unknown): T {
	try {
		return parse(value);
	} catch {
		error(502, 'Musify returned invalid notifications.');
	}
}

export function readNotificationId(value: string): string {
	if (!UUID_PATTERN.test(value)) {
		error(400, 'Invalid notification.');
	}

	return value;
}

export function readInvitationTarget(value: unknown): InvitationTarget {
	const body = (value ?? {}) as Record<string, unknown>;
	const { resourceKind, resourceId, decision } = body;

	if (
		(resourceKind !== 'Track' && resourceKind !== 'PlayList') ||
		(decision !== 'accept' && decision !== 'reject') ||
		typeof resourceId !== 'string' ||
		!UUID_PATTERN.test(resourceId)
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

	return parseOrFail(parseNotificationPage, page);
}

export async function loadUnreadCount(api: ApiClient, signal: AbortSignal): Promise<number> {
	const count = unwrapApiResponse(
		await api.GET('/notifications/unread-count', { cache: 'no-store', signal })
	);

	return parseOrFail(parseUnreadCount, count);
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
