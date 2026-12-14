import { isRecord } from '#lib/data/guards';
import type { components } from '#lib/api/playback-schema';
import { isUuid } from '#lib/data/ids';
import type { PlaybackDevice, PlaybackDeviceType } from '#lib/types/music';

type TrackStream = components['schemas']['TrackStreamResponse'];

/** A stream whose preview length has been validated as a whole number of seconds. */
type ParsedTrackStream = Omit<TrackStream, 'previewDurationSeconds'> & {
	previewDurationSeconds: number | null;
};

export function parseTrackStream(value: unknown): ParsedTrackStream {
	if (!isRecord(value)) {
		throw new Error('Invalid stream response.');
	}

	const stream = value;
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

const DEVICE_TYPES: readonly PlaybackDeviceType[] = ['Web', 'Desktop', 'Mobile'];

export function parsePlaybackDevices(value: unknown): PlaybackDevice[] {
	if (!Array.isArray(value)) {
		throw new Error('Invalid playback devices response.');
	}

	return value.map((item: unknown) => {
		const device: Record<string, unknown> = isRecord(item) ? item : {};

		if (
			!isUuid(device.id) ||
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
