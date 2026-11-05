import type { components } from '#lib/api/schema';

export type TrackStream = components['schemas']['TrackStreamResponse'];

export function parseTrackStream(value: unknown): TrackStream {
	if (typeof value !== 'object' || value === null) {
		throw new Error('Invalid stream response.');
	}

	const stream = value as Record<string, unknown>;
	const expiresInSeconds = Number(stream.expiresInSeconds);

	if (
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
		listenId: stream.listenId
	};
}

export function createStreamUrl(stream: TrackStream): string {
	const mediaUrl = new URL(stream.manifestUrl);
	mediaUrl.searchParams.set('t', stream.ticket);

	return mediaUrl.href;
}
