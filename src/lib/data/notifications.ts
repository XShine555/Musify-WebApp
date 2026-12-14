import type { components } from '#lib/api/schema';

export type AppNotification = components['schemas']['NotificationResponse'];
export type NotificationType = components['schemas']['NotificationType'];
export type NotificationResourceKind = components['schemas']['NotificationResourceKind'];

export type NotificationPage = {
	items: AppNotification[];
	pageNumber: number;
	hasNextPage: boolean;
};

export type InvitationDecision = 'accept' | 'reject';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const MAX_BADGE_COUNT = 99;

const NOTIFICATION_TYPES: readonly NotificationType[] = [
	'Unknown',
	'CoAuthorInvitationReceived',
	'CoAuthorInvitationAccepted',
	'CoAuthorInvitationRejected',
	'CoAuthorRemoved',
	'CoAuthorLeft'
];
const RESOURCE_KINDS: readonly NotificationResourceKind[] = ['Unknown', 'Track', 'PlayList'];

export function isNotification(value: unknown): value is AppNotification {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	const item = value as Record<string, unknown>;

	return (
		typeof item.id === 'string' &&
		NOTIFICATION_TYPES.includes(item.type as NotificationType) &&
		typeof item.actorUserId === 'string' &&
		typeof item.actorName === 'string' &&
		RESOURCE_KINDS.includes(item.resourceKind as NotificationResourceKind) &&
		typeof item.resourceId === 'string' &&
		typeof item.resourceName === 'string' &&
		typeof item.createdAt === 'string' &&
		(item.readAt === null || typeof item.readAt === 'string')
	);
}

export function parseNotificationPage(value: unknown): NotificationPage {
	const page = (value ?? {}) as Record<string, unknown>;
	const pageNumber = Number(page.pageNumber);

	if (
		!Array.isArray(page.items) ||
		!page.items.every(isNotification) ||
		!Number.isSafeInteger(pageNumber) ||
		pageNumber < 1 ||
		typeof page.hasNextPage !== 'boolean'
	) {
		throw new Error('Invalid notification page.');
	}

	return { items: page.items, pageNumber, hasNextPage: page.hasNextPage };
}

export function parseUnreadCount(value: unknown): number {
	const count = Number((value as { count?: unknown } | null)?.count);

	if (!Number.isSafeInteger(count) || count < 0) {
		throw new Error('Invalid unread notification count.');
	}

	return count;
}

export function canDecideInvitation(notification: AppNotification): boolean {
	return (
		notification.type === 'CoAuthorInvitationReceived' &&
		(notification.resourceKind === 'Track' || notification.resourceKind === 'PlayList')
	);
}

export function describeNotification(notification: AppNotification): string {
	const { actorName, resourceName } = notification;

	switch (notification.type) {
		case 'CoAuthorInvitationReceived':
			return `${actorName} invited you to collaborate on ${resourceName}.`;
		case 'CoAuthorInvitationAccepted':
			return `${actorName} accepted the invitation to collaborate on ${resourceName}.`;
		case 'CoAuthorInvitationRejected':
			return `${actorName} declined the invitation to collaborate on ${resourceName}.`;
		case 'CoAuthorRemoved':
			return `${actorName} removed you from ${resourceName}.`;
		case 'CoAuthorLeft':
			return `${actorName} stopped collaborating on ${resourceName}.`;
		case 'Unknown':
			return resourceName;
	}
}

function describeAge(createdAt: string, now: number): string {
	const ageMs = now - Date.parse(createdAt);

	if (!Number.isFinite(ageMs)) {
		return '';
	}

	if (ageMs < MINUTE_MS) {
		return 'Just now';
	}

	if (ageMs < HOUR_MS) {
		return `${Math.floor(ageMs / MINUTE_MS)} min ago`;
	}

	if (ageMs < DAY_MS) {
		return `${Math.floor(ageMs / HOUR_MS)} h ago`;
	}

	const days = Math.floor(ageMs / DAY_MS);

	return days === 1 ? '1 day ago' : `${days} days ago`;
}

function describeResourceKind(kind: NotificationResourceKind): string {
	switch (kind) {
		case 'Track':
			return 'Song';
		case 'PlayList':
			return 'Playlist';
		case 'Unknown':
			return '';
	}
}

export function describeNotificationMeta(notification: AppNotification, now: number): string {
	return [describeAge(notification.createdAt, now), describeResourceKind(notification.resourceKind)]
		.filter(Boolean)
		.join(' · ');
}

export function formatUnreadBadge(count: number): string {
	return count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count);
}
