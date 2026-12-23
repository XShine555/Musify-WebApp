import {
	createGuard,
	isBoolean,
	isListOf,
	isPositiveInteger,
	isNullable,
	isOneOf,
	isRecord,
	isString,
	requireValid
} from '#lib/data/guards';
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

const isNotification = createGuard<AppNotification>({
	id: isString,
	type: isOneOf(NOTIFICATION_TYPES),
	actorUserId: isString,
	actorName: isString,
	resourceKind: isOneOf(RESOURCE_KINDS),
	resourceId: isString,
	resourceName: isString,
	createdAt: isString,
	readAt: isNullable(isString)
});

// A type or kind added to the API after this build is shown as a plain notice.
export function toNotification(value: AppNotification): AppNotification {
	return requireValid(
		isNotification,
		{
			...value,
			type: isOneOf(NOTIFICATION_TYPES)(value.type) ? value.type : 'Unknown',
			resourceKind: isOneOf(RESOURCE_KINDS)(value.resourceKind) ? value.resourceKind : 'Unknown'
		},
		'notification'
	);
}

const isNotificationPage = createGuard<NotificationPage>({
	items: isListOf(isNotification),
	pageNumber: isPositiveInteger,
	hasNextPage: isBoolean
});

/** Checks a page of notifications sent by this app's own route. */
export function parseNotificationPage(value: unknown): NotificationPage {
	if (!isNotificationPage(value)) {
		throw new Error('Invalid notification page.');
	}

	return value;
}

export function parseUnreadCount(value: unknown): number {
	const count = Number(isRecord(value) ? value.count : undefined);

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
