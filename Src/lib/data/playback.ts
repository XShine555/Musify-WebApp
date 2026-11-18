import type { components } from '#lib/api/playback-schema';
import type { PlaybackDevice, PlaybackDeviceType } from '#lib/types/music';

export type TrackStream = components['schemas']['TrackStreamResponse'];

export function parseTrackStream(value: unknown): TrackStream {
	if (typeof value !== 'object' || value === null) {
		throw new Error('Invalid stream response.');
	}

	const stream = value as Record<string, unknown>;
	const expiresInSeconds = Number(stream.expiresInSeconds);
	const previewDurationSeconds = stream.previewDurationSeconds ?? null;

	if (
		(previewDurationSeconds !== null &&
			(typeof previewDurationSeconds !== 'number' ||
				!Number.isInteger(previewDurationSeconds) ||
				previewDurationSeconds <= 0)) ||
		typeof stream.manifestUrl !== 'string' ||
		typeof stream.ticket !== 'string' ||
		!stream.ticket.trim() ||
		!Number.isFinite(expiresInSeconds) ||
		expiresInSeconds <= 0 ||
		(stream.listenId !== undefined &&
			stream.listenId !== null &&
			typeof stream.listenId !== 'string')
	) {
		throw new Error('Invalid stream response.');
	}

	const mediaUrl = new URL(stream.manifestUrl);

	if (!['http:', 'https:'].includes(mediaUrl.protocol) || mediaUrl.username || mediaUrl.password) {
		throw new Error('Invalid media URL.');
	}

	return {
		manifestUrl: mediaUrl.href,
		ticket: stream.ticket,
		expiresInSeconds,
		previewDurationSeconds,
		listenId: stream.listenId
	};
}

export function createStreamUrl(stream: TrackStream): string {
	const mediaUrl = new URL(stream.manifestUrl);
	mediaUrl.searchParams.set('t', stream.ticket);

	return mediaUrl.href;
}

const DEVICE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEVICE_TYPES: readonly PlaybackDeviceType[] = ['Web', 'Desktop', 'Mobile'];

export function isPlaybackDeviceId(value: unknown): value is string {
	return typeof value === 'string' && DEVICE_ID_PATTERN.test(value);
}

export function parsePlaybackDevices(value: unknown): PlaybackDevice[] {
	if (!Array.isArray(value)) {
		throw new Error('Invalid playback devices response.');
	}

	return value.map((item: unknown) => {
		const device =
			typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};

		if (
			!isPlaybackDeviceId(device.id) ||
			typeof device.name !== 'string' ||
			!DEVICE_TYPES.includes(device.type as PlaybackDeviceType) ||
			typeof device.isActive !== 'boolean'
		) {
			throw new Error('Invalid playback device.');
		}

		return {
			id: device.id,
			name: device.name,
			type: device.type as PlaybackDeviceType,
			isActive: device.isActive
		};
	});
}
