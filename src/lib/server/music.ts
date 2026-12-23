import { error, isHttpError } from '@sveltejs/kit';

import { isApiUserId } from '#lib/data/ids';
import { AUDIO_STATUSES, toManagedTrack } from '#lib/data/music';
import { isGenre, type Genre } from '#lib/data/upload';
import { COLLECT_PAGE_SIZE_ITEMS, collectLibraryItems } from '#lib/server/library';
import { createMusicLayoutFixture } from '#lib/server/music-layout-fixture';
import {
	convertItems,
	readPageNumber,
	readSearchText,
	sliceItemPage,
	toItemPage
} from '#lib/server/pagination';
import { unwrapApiResponse, type ApiClient } from '#lib/server/api-client';
import type { ManagedTrack } from '#lib/types/music';
import type { ItemPage } from '#lib/types/pagination';

const MUSIC_PAGE_SIZE = 25;
// Leaves room for co-authored songs, which are skipped, without a second request most of the time.
const LIMITED_PAGE_SIZE = 20;

/** The processed songs a user owns, reading only as many pages as `limit` needs. */
export async function loadCompletedSongs(
	api: ApiClient,
	userId: string,
	options: { limit?: number } = {}
): Promise<ManagedTrack[]> {
	const { limit } = options;

	try {
		return await collectLibraryItems(
			async (pageNumber) => {
				const page = unwrapApiResponse(
					await api.GET('/tracks/users/{userId}', {
						params: {
							path: { userId },
							query: {
								pageNumber,
								pageSize: limit === undefined ? COLLECT_PAGE_SIZE_ITEMS : LIMITED_PAGE_SIZE,
								audioStatus: 'Completed'
							}
						},
						cache: 'no-store'
					})
				);

				return { ...page, items: convertItems(page.items, toManagedTrack) };
			},
			{
				limit,
				// This endpoint lists user associations, which can include someone else's songs.
				accept: (track) => track.ownerUserId === userId && track.audioStatus === 'Completed'
			}
		);
	} catch (cause) {
		if (isHttpError(cause)) {
			throw cause;
		}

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
		loadCompletedSongs(api, userId)
	]);

	if (creator?.id !== userId || typeof creator.name !== 'string' || !creator.name.trim()) {
		error(502, 'Musify returned an invalid song creator.');
	}

	return { creatorName: creator.name, tracks };
}
