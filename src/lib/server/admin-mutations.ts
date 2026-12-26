import { error } from '@sveltejs/kit';

import { readAdminResourceKind, toAdminAlbum, toAdminPlaylist, toAdminSong } from '#lib/data/admin';
import { isRecord } from '#lib/data/guards';
import { isGenreName, type Genre } from '#lib/data/upload';
import { readApiUserId, readUuid, transformApiData } from '#lib/server/admin';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import { toUpstreamStatus } from '#lib/server/endpoint';
import type { AdminAlbum, AdminPlaylist, AdminResourceKind, AdminSong } from '#lib/types/admin';

// Matches the API limit on the reason recorded in the activity log.
const ADMIN_REASON_MAX_LENGTH = 500;

type AdminResource = { kind: AdminResourceKind; id: string };

/** The resource an administration API route names, as `/api/admin/{kind}/{id}`. */
export function readAdminResource(params: { kind: string; id: string }): AdminResource {
	const kind = readAdminResourceKind(params.kind);

	if (kind === null) {
		error(404, 'Not found');
	}

	return { kind, id: readUuid(params.id, 'Invalid resource id.') };
}

function readRecord(value: unknown): Record<string, unknown> {
	if (!isRecord(value)) {
		error(400, 'Invalid administration request.');
	}

	return value;
}

function readRequiredText(value: unknown, field: string): string {
	if (typeof value !== 'string' || !value.trim()) {
		error(400, `The ${field} is required.`);
	}

	return value.trim();
}

function readOptionalText(value: unknown, field: string): string | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== 'string') {
		error(400, `Invalid ${field}.`);
	}

	return value.trim() || null;
}

function readReason(value: unknown): string {
	const reason = readRequiredText(value, 'reason');

	if (reason.length > ADMIN_REASON_MAX_LENGTH) {
		error(400, `The reason must have at most ${ADMIN_REASON_MAX_LENGTH} characters.`);
	}

	return reason;
}

function readOwnerUserId(body: Record<string, unknown>, message: string): string {
	if (typeof body.ownerUserId !== 'string') {
		error(400, message);
	}

	return readApiUserId(body.ownerUserId);
}

function readBoolean(value: unknown, field: string): boolean {
	if (typeof value !== 'boolean') {
		error(400, `Invalid ${field}.`);
	}

	return value;
}

function readTrackIds(value: unknown): string[] {
	if (!Array.isArray(value)) {
		error(400, 'Invalid track list.');
	}

	return value.map((trackId: unknown) => {
		if (typeof trackId !== 'string') {
			error(400, 'Invalid track id.');
		}

		return readUuid(trackId, 'Invalid track id.');
	});
}

function readCoAuthorRemovals(value: unknown): string[] {
	if (!Array.isArray(value)) {
		error(400, 'Invalid co-author list.');
	}

	return value.map((userId: unknown) => {
		if (typeof userId !== 'string') {
			error(400, 'Invalid co-author.');
		}

		return readApiUserId(userId);
	});
}

function requireNoContent(result: { response: Response }, message: string): void {
	const status = result.response.status;

	if (status !== 204) {
		error(toUpstreamStatus(status), message);
	}
}

/**
 * A change that fails after taking off co-authors can be sent again, so the ones that are already
 * gone do not stop it. If the resource itself is missing, saving it reports that.
 */
function requireCoAuthorRemoved(result: { response: Response }, message: string): void {
	if (result.response.status !== 404) {
		requireNoContent(result, message);
	}
}

function readGenres(value: unknown): Genre[] {
	if (!Array.isArray(value) || !value.every(isGenreName)) {
		error(400, 'Invalid song genres.');
	}

	return value;
}

function readReleaseYear(value: unknown): number | null {
	if (value === null) {
		return null;
	}

	if (typeof value !== 'number' || !Number.isInteger(value)) {
		error(400, 'Invalid release year.');
	}

	return value;
}

function toApiPlaylistVisibility(value: unknown) {
	switch (value) {
		case 'public':
			return 'Public' as const;
		case 'private':
			return 'Private' as const;
		default:
			error(400, 'Invalid playlist visibility.');
	}
}

export async function changeAdminSong(
	api: ApiClient,
	trackId: string,
	value: unknown
): Promise<AdminSong> {
	const body = readRecord(value);
	const change = {
		ownerUserId: readOwnerUserId(body, 'Invalid song author.'),
		title: readRequiredText(body.title, 'title'),
		tags: readGenres(body.genres),
		isExplicit: readBoolean(body.isExplicit, 'explicit content flag'),
		reason: readReason(body.reason)
	};
	const removedCoAuthors = readCoAuthorRemovals(body.removedCoAuthorUserIds);

	// Co-authors go first, so the saved song comes back without them.
	for (const userId of removedCoAuthors) {
		requireCoAuthorRemoved(
			await api.POST('/admin/tracks/{trackId}/co-authors/{userId}/removal', {
				params: { path: { trackId, userId } },
				body: { reason: change.reason },
				cache: 'no-store'
			}),
			'The song co-author could not be removed.'
		);
	}

	const response = unwrapApiResponse(
		await api.PUT('/admin/tracks/{trackId}', {
			params: { path: { trackId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminSong(response), 'Musify returned an invalid song.');
}

export async function changeAdminPlaylist(
	api: ApiClient,
	playlistId: string,
	value: unknown
): Promise<AdminPlaylist> {
	const body = readRecord(value);
	const change = {
		ownerUserId: readOwnerUserId(body, 'Invalid playlist owner.'),
		name: readRequiredText(body.name, 'playlist name'),
		description: readOptionalText(body.description, 'description'),
		visibility: toApiPlaylistVisibility(body.visibility),
		trackIds: readTrackIds(body.trackIds),
		reason: readReason(body.reason)
	};
	const removedCoAuthors = readCoAuthorRemovals(body.removedCoAuthorUserIds);

	// Co-authors go first, so the saved playlist comes back without them.
	for (const userId of removedCoAuthors) {
		requireCoAuthorRemoved(
			await api.POST('/admin/playlists/{playlistId}/co-authors/{userId}/removal', {
				params: { path: { playlistId, userId } },
				body: { reason: change.reason },
				cache: 'no-store'
			}),
			'The playlist co-author could not be removed.'
		);
	}

	const response = unwrapApiResponse(
		await api.PUT('/admin/playlists/{playlistId}', {
			params: { path: { playlistId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminPlaylist(response), 'Musify returned an invalid playlist.');
}

export async function changeAdminAlbum(
	api: ApiClient,
	albumId: string,
	value: unknown
): Promise<AdminAlbum> {
	const body = readRecord(value);
	const change = {
		ownerUserId: readOwnerUserId(body, 'Invalid album author.'),
		title: readRequiredText(body.title, 'title'),
		description: readOptionalText(body.description, 'description'),
		releaseYear: readReleaseYear(body.releaseYear),
		trackIds: readTrackIds(body.trackIds),
		reason: readReason(body.reason)
	};

	const response = unwrapApiResponse(
		await api.PUT('/admin/albums/{albumId}', {
			params: { path: { albumId } },
			body: change,
			cache: 'no-store'
		})
	);

	return transformApiData(() => toAdminAlbum(response), 'Musify returned an invalid album.');
}

export async function deleteAdminResource(
	api: ApiClient,
	resource: AdminResource,
	value: unknown
): Promise<void> {
	const body = { reason: readReason(readRecord(value).reason) };
	let result;

	switch (resource.kind) {
		case 'song':
			result = await api.POST('/admin/tracks/{trackId}/deletion', {
				params: { path: { trackId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'playlist':
			result = await api.POST('/admin/playlists/{playlistId}/deletion', {
				params: { path: { playlistId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'album':
			result = await api.POST('/admin/albums/{albumId}/deletion', {
				params: { path: { albumId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
	}

	requireNoContent(result, `The ${resource.kind} could not be deleted.`);
}

export async function changeAdminCover(
	api: ApiClient,
	resource: AdminResource,
	value: unknown
): Promise<void> {
	const { imageIntentId, reason } = readRecord(value);

	if (typeof imageIntentId !== 'string') {
		error(400, 'Invalid cover.');
	}

	const body = {
		imageIntentId: readUuid(imageIntentId, 'Invalid cover.'),
		reason: readReason(reason)
	};
	let result;

	switch (resource.kind) {
		case 'song':
			result = await api.PATCH('/admin/tracks/{trackId}/image', {
				params: { path: { trackId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'playlist':
			result = await api.PATCH('/admin/playlists/{playlistId}/image', {
				params: { path: { playlistId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
		case 'album':
			result = await api.PATCH('/admin/albums/{albumId}/image', {
				params: { path: { albumId: resource.id } },
				body,
				cache: 'no-store'
			});
			break;
	}

	requireNoContent(result, `The ${resource.kind} cover could not be changed.`);
}

/** Chooses the playlist that Home features, which replaces the current one, or stops featuring it. */
export async function featureAdminPlaylist(
	api: ApiClient,
	playlistId: string,
	value: unknown
): Promise<void> {
	const body = readRecord(value);
	const result = await api.PUT('/admin/playlists/{playlistId}/featured', {
		params: { path: { playlistId } },
		body: {
			isFeatured: readBoolean(body.isFeatured, 'featured flag'),
			reason: readReason(body.reason)
		},
		cache: 'no-store'
	});

	requireNoContent(result, 'The featured playlist could not be changed.');
}
