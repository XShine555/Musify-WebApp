import { error, isHttpError } from '@sveltejs/kit';

import type { components } from '#lib/api/schema';
import { isApiUserId } from '#lib/data/ids';
import { AUDIO_STATUSES, toManagedTrack } from '#lib/data/music';
import { isGenre, type Genre } from '#lib/data/upload';
import { COLLECT_PAGE_SIZE_ITEMS, collectLibraryItems } from '#lib/server/library';
import { createMusicLayoutFixture } from '#lib/server/music-layout-fixture';
import { readPageNumber, readSearchText, sliceItemPage, toItemPage } from '#lib/server/pagination';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import type { ManagedTrack } from '#lib/types/music';
import type { ItemPage } from '#lib/types/pagination';

type TrackPage = components['schemas']['PageResponseOfTrackResponse'];

const MUSIC_PAGE_SIZE = 25;

export async function loadUserMusic(api: ApiClient, userId: string) {
	const tracks = await collectLibraryItems(async (pageNumber): Promise<TrackPage> =>
		unwrapApiResponse(
			await api.GET('/tracks/users/{userId}', {
				params: { path: { userId }, query: { pageNumber, pageSize: COLLECT_PAGE_SIZE_ITEMS } },
				cache: 'no-store'
			})
		)
	);

	try {
		if (tracks.some((track) => typeof track?.ownerUserId !== 'string' || !track.ownerUserId)) {
			throw new Error('Missing song owner.');
		}

		// This endpoint lists user associations, which can include someone else's songs.
		return tracks.filter((track) => track.ownerUserId === userId).map(toManagedTrack);
	} catch {
		error(502, 'Musify returned invalid uploaded songs.');
	}
}

type UserMusicFilters = {
	search: string;
	genre: Genre | null;
	audioStatus: ManagedTrack['audioStatus'] | null;
	pageNumber: number;
};

export function readUserMusicFilters(url: URL): UserMusicFilters {
	const genre = url.searchParams.get('genre');
	const audioStatus = url.searchParams.get('status');

	if (genre !== null && !isGenre(genre)) {
		error(400, 'Invalid song genre.');
	}

	const parsedAudioStatus = AUDIO_STATUSES.find((status) => status === audioStatus) ?? null;

	if (audioStatus !== null && parsedAudioStatus === null) {
		error(400, 'Invalid song processing status.');
	}

	return {
		search: readSearchText(url),
		genre,
		audioStatus: parsedAudioStatus,
		pageNumber: readPageNumber(url)
	};
}

export async function loadUserMusicPage(
	api: ApiClient,
	userId: string,
	filters: UserMusicFilters
): Promise<ItemPage<ManagedTrack>> {
	const response = unwrapApiResponse(
		await api.GET('/tracks/users/{userId}', {
			params: {
				path: { userId },
				query: {
					pageNumber: filters.pageNumber,
					pageSize: MUSIC_PAGE_SIZE,
					...(filters.search ? { search: filters.search } : {}),
					...(filters.genre ? { genre: filters.genre } : {}),
					...(filters.audioStatus ? { audioStatus: filters.audioStatus } : {})
				}
			},
			cache: 'no-store'
		})
	);

	try {
		// Songs the user co-authors are listed with their own; each keeps its real owner.
		return toItemPage(response, toManagedTrack);
	} catch (cause) {
		if (isHttpError(cause)) {
			throw cause;
		}

		error(502, 'Musify returned invalid uploaded songs.');
	}
}

export function pageUserMusicFixture(filters: UserMusicFilters): ItemPage<ManagedTrack> {
	const search = filters.search.toLowerCase();
	const tracks = createMusicLayoutFixture().filter(
		(track) =>
			(!filters.audioStatus || track.audioStatus === filters.audioStatus) &&
			(!filters.genre || track.genres.includes(filters.genre)) &&
			`${track.title} ${track.artist}`.toLowerCase().includes(search)
	);

	return sliceItemPage(tracks, { pageNumber: filters.pageNumber, pageSize: MUSIC_PAGE_SIZE });
}

export async function loadCreatedSongs(api: ApiClient, userId: string) {
	if (!isApiUserId(userId)) {
		error(400, 'Invalid creator ID.');
	}

	const [creator, tracks] = await Promise.all([
		api
			.GET('/users/{id}', { params: { path: { id: userId } }, cache: 'no-store' })
			.then(unwrapApiResponse),
		loadUserMusic(api, userId)
	]);

	if (creator?.id !== userId || typeof creator.name !== 'string' || !creator.name.trim()) {
		error(502, 'Musify returned an invalid song creator.');
	}

	return {
		creatorName: creator.name,
		tracks: tracks.filter((track) => track.audioStatus === 'Completed')
	};
}
