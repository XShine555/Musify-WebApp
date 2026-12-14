import type { AppNotification } from '#lib/data/notifications';

const MINUTE_MS = 60_000;

// Demo-only content that mirrors the Figma notification states. The ids never reach the API.
export function createNotificationsLayoutFixture(now: number): AppNotification[] {
	const minutesAgo = (minutes: number) => new Date(now - minutes * MINUTE_MS).toISOString();

	return [
		{
			id: 'demo-notification-invitation',
			type: 'CoAuthorInvitationReceived',
			actorUserId: 'demo-marco',
			actorName: 'Marco Díaz',
			resourceKind: 'Track',
			resourceId: 'demo-track',
			resourceName: 'Raging Wolf',
			createdAt: minutesAgo(5),
			readAt: null
		},
		{
			id: 'demo-notification-accepted',
			type: 'CoAuthorInvitationAccepted',
			actorUserId: 'demo-ana',
			actorName: 'Ana Ruiz',
			resourceKind: 'PlayList',
			resourceId: 'demo-playlist',
			resourceName: 'Late Night Drive',
			createdAt: minutesAgo(120),
			readAt: null
		},
		{
			id: 'demo-notification-left',
			type: 'CoAuthorLeft',
			actorUserId: 'demo-luis',
			actorName: 'Luis Vega',
			resourceKind: 'Track',
			resourceId: 'demo-left-track',
			resourceName: 'Sunset Lover',
			createdAt: minutesAgo(3 * 24 * 60),
			readAt: minutesAgo(2 * 24 * 60)
		}
	];
}
