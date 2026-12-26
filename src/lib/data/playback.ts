import type { components } from '#lib/api/schema';
import {
	createGuard,
	isBoolean,
	isListOf,
	isNonnegativeInteger,
	isNonnegativeNumber,
	isNullable,
	isOneOf,
	isRecord,
	isString,
	isText,
	toNumber
} from '#lib/data/guards';
import { isUuid } from '#lib/data/ids';
import type { PlaybackDevice, PlaybackDeviceType } from '#lib/types/music';

type ApiSchemas = components['schemas'];
type TrackStream = ApiSchemas['TrackStreamResponse'];
type QueueSnapshot = ApiSchemas['PlayBackSnapshotResponse'];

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

/** Accepts the seconds the API sends as a number or numeric string. */
function isSeconds(value: unknown): value is number | string {
	return isNonnegativeNumber(toNumber(value));
}

const isContextType = isOneOf<ApiSchemas['PlayBackContextDto']['type']>([
	'Playlist',
	'Album',
	'Mix',
	'Favorites',
	'Library',
	'Track',
	'Selection'
]);

function isQueueContext(value: unknown): value is ApiSchemas['PlayBackContextDto'] {
	if (!isRecord(value) || !isContextType(value.type)) {
		return false;
	}

	switch (value.type) {
		case 'Playlist':
		case 'Album':
		case 'Mix':
		case 'Track':
			return isText(value.id);
		case 'Selection':
			return isListOf(isText)(value.trackIds);
		case 'Favorites':
		case 'Library':
			return true;
	}
}

const isQueueEntry = createGuard<ApiSchemas['QueueEntryResponse']>({
	id: isText,
	trackId: isText,
	sourceItemId: isNullable(isText),
	originalOrder: isNonnegativeInteger,
	origin: isOneOf(['Playlist', 'Album', 'Mix', 'Favorites', 'Library', 'Track', 'Selection']),
	isPriority: isBoolean,
	section: isOneOf(['Unknown', 'Context', 'Manual', 'Autoplay'])
});

const isQueueTrack = createGuard<ApiSchemas['QueueTrackResponse']>({
	id: isText,
	title: isString,
	artist: isString,
	artistUserId: isText,
	durationSeconds: isSeconds
});

const isQueueState = createGuard<ApiSchemas['PlayBackStateResponse']>({
	items: isListOf(isQueueEntry),
	currentEntryId: isNullable(isText),
	context: isNullable(isQueueContext),
	shuffle: isBoolean,
	repeat: isOneOf(['Off', 'Track']),
	isAutoplayEnabled: isBoolean,
	activeDeviceId: isNullable(isText),
	updatedAt: isNullable(isString),
	positionSeconds: isSeconds,
	positionRevision: isNonnegativeInteger,
	isPlaying: isBoolean
});

const isQueueSnapshot = createGuard<QueueSnapshot>({
	version: isNonnegativeInteger,
	state: isQueueState,
	tracks: isListOf(isQueueTrack),
	contextTitle: isNullable(isString)
});

/** Checks the queue state the API answers and the event stream delivers. */
export function parseQueueSnapshot(value: unknown): QueueSnapshot {
	if (!isQueueSnapshot(value)) {
		throw new Error('Invalid playback queue.');
	}

	return value;
}
