import { describe, expect, it } from 'vitest';

import { createTypedApiClient } from '#lib/server/api-client';
import {
	createPlaylist,
	deletePlaylist,
	removePlaylistTrack,
	loadUserPlaylists,
	reservePlaylistCover,
	changePlaylist,
	changePlaylistImage
} from '#lib/server/playlists';
import { parsePlaylist } from '#lib/data/playlists';
import { savePlaylistDraft } from '#lib/playlists/save';
import { removePlaylistSong } from '#lib/playlists/membership';
import {
	createPlaylistMutationState,
	PlaylistMutationCoordinator
} from '#lib/playlists/mutations.svelte.ts';

const playlistId = '11111111-1111-4111-8111-111111111111';
const secondId = '22222222-2222-4222-8222-222222222222';
const intentId = '33333333-3333-4333-8333-333333333333';
const playlist = {
	id: playlistId,
	name: 'My playlist',
	description: 'Original description',
	visibility: 'Private' as const,
	updatedAt: '2026-10-09T10:00:00Z',
	role: 'Owner' as const,
	trackCount: 0,
	coverTrackIds: []
};
const metadata = {
	name: 'Updated name',
	description: 'Updated description',
	visibility: 'Public',
	pictureIntentId: null
};
const draft = {
	name: 'New playlist',
	description: '',
	visibility: 'Private' as const,
	cover: null
};

describe('Playlist mutation coordination', () => {
	it('shares pending and uncertain locks across consumers but isolates layout instances', () => {
		const sharedState = createPlaylistMutationState();
		const detailConsumer = new PlaylistMutationCoordinator(sharedState);
		const menuConsumer = new PlaylistMutationCoordinator(sharedState);
		const otherLayout = new PlaylistMutationCoordinator(createPlaylistMutationState());

		expect(detailConsumer.begin('delete', playlistId)).toBe(true);
		expect(menuConsumer.status('delete', playlistId)).toBe('pending');
		expect(menuConsumer.begin('delete', playlistId)).toBe(false);
		detailConsumer.markUncertain('delete', playlistId);
		expect(menuConsumer.status('delete', playlistId)).toBe('uncertain');
		expect(menuConsumer.begin('delete', playlistId)).toBe(false);
		expect(otherLayout.begin('delete', playlistId)).toBe(true);

		expect(menuConsumer.begin('remove', playlistId, secondId)).toBe(true);
		expect(detailConsumer.status('remove', playlistId, secondId)).toBe('pending');
		menuConsumer.markUncertain('remove', playlistId, secondId);
		expect(detailConsumer.hasOperationLock('remove', playlistId)).toBe(true);
		expect(detailConsumer.hasUncertainOperationLock('remove', playlistId)).toBe(true);
		expect(detailConsumer.begin('remove', playlistId, secondId)).toBe(false);

		detailConsumer.complete('remove', playlistId, secondId);
		expect(menuConsumer.hasOperationLock('remove', playlistId)).toBe(false);
		expect(menuConsumer.begin('remove', playlistId, secondId)).toBe(true);
		menuConsumer.complete('remove', playlistId, secondId);
		detailConsumer.complete('delete', playlistId);
		expect(menuConsumer.isLocked('delete', playlistId)).toBe(false);
	});
});

describe('Playlist services', () => {
	it('sends one removal and accepts the empty 204 response', async () => {
		const requests: Request[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'private-token',
			fetch: async (input) => {
				requests.push(input as Request);

				return new Response(null, { status: 204 });
			}
		});

		await removePlaylistTrack(api, playlistId, secondId);
		await expect(removePlaylistTrack(api, playlistId, 'sample')).rejects.toMatchObject({
			status: 400
		});
		await expect(removePlaylistTrack(api, 'sample', secondId)).rejects.toMatchObject({
			status: 400
		});

		expect(requests).toHaveLength(1);
		expect(requests[0]).toMatchObject({
			method: 'DELETE',
			url: `https://api.example/playlists/${playlistId}/tracks/${secondId}`,
			cache: 'no-store'
		});
		expect(requests[0]?.headers.get('authorization')).toBe('Bearer private-token');
	});

	it('leaves permissions to the API and passes on its refusals', async () => {
		const methods: string[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				methods.push((input as Request).method);

				return Response.json({ title: 'Forbidden' }, { status: 403 });
			}
		});

		for (const operation of [
			() => changePlaylist(api, playlistId, metadata),
			() => changePlaylistImage(api, playlistId, { imageIntentId: intentId }),
			() => removePlaylistTrack(api, playlistId, secondId),
			() => deletePlaylist(api, playlistId)
		]) {
			await expect(operation()).rejects.toMatchObject({ status: 403 });
		}

		expect(methods).toEqual(['PUT', 'PATCH', 'DELETE', 'DELETE']);
	});

	it('grants no permission for a role it does not know', () => {
		expect(parsePlaylist({ ...playlist, role: 'CoAuthor' }).role).toBe('CoAuthor');
		expect(parsePlaylist({ ...playlist, role: 'Unknown' }).role).toBe('None');
		expect(parsePlaylist({ ...playlist, role: undefined }).role).toBe('None');
	});

	it('retains an upstream removal failure instead of reporting success', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) =>
				(input as Request).method === 'DELETE'
					? new Response(null, { status: 503 })
					: Response.json({ pageNumber: 1, hasNextPage: false, items: [playlist] })
		});

		await expect(removePlaylistTrack(api, playlistId, secondId)).rejects.toMatchObject({
			status: 503
		});
	});
	it('loads all personal pages with their counts in one request each', async () => {
		const requests: Request[] = [];
		const subject = '987654321098765432';
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			accessToken: 'private-token',
			fetch: async (input) => {
				const request = input as Request;
				requests.push(request);
				const url = new URL(request.url);
				expect(url.pathname).toBe(`/playlists/users/${subject}`);
				const pageNumber = Number(url.searchParams.get('pageNumber'));

				return Response.json({
					pageNumber,
					hasNextPage: pageNumber === 1,
					items: [
						{
							...playlist,
							id: pageNumber === 1 ? playlistId : secondId,
							trackCount: '17',
							mediumImageKeyName: 'private-bucket-key'
						}
					]
				});
			}
		});

		const results = await loadUserPlaylists(api, { userId: subject });
		expect(results.map((item) => item.trackCount)).toEqual([17, 17]);
		expect(requests).toHaveLength(2);
		expect(JSON.stringify(results)).not.toContain('private-bucket-key');
		expect(
			requests.every(
				(request) =>
					request.cache === 'no-store' &&
					request.headers.get('authorization') === 'Bearer private-token'
			)
		).toBe(true);
	});

	it('creates without a cover using only supported metadata', async () => {
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input as Request;
				expect(request.method).toBe('POST');
				expect(await request.json()).toEqual(metadata);

				return Response.json(playlist);
			}
		});

		expect((await createPlaylist(api, { ...metadata, userId: 'forged-owner' })).id).toBe(
			playlistId
		);
	});

	it('sends the full metadata of an edit', async () => {
		let updates = 0;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input as Request;
				updates += 1;
				expect(request.method).toBe('PUT');
				expect(new URL(request.url).pathname).toBe(`/playlists/${playlistId}`);
				expect(await request.json()).toEqual({
					name: metadata.name,
					description: metadata.description,
					visibility: 'Public'
				});

				return Response.json({
					...playlist,
					name: metadata.name,
					description: metadata.description,
					visibility: 'Public'
				});
			}
		});

		expect((await changePlaylist(api, playlistId, metadata)).name).toBe(metadata.name);
		await expect(changePlaylist(api, playlistId, { ...metadata, name: ' ' })).rejects.toMatchObject(
			{ status: 400 }
		);
		expect(updates).toBe(1);
	});

	it('clears the description by sending null in the full metadata', async () => {
		const bodies: unknown[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input as Request;
				bodies.push(await request.json());

				return Response.json({ ...playlist, description: null });
			}
		});

		await changePlaylist(api, playlistId, { ...metadata, description: '' });

		expect(bodies).toEqual([{ name: metadata.name, description: null, visibility: 'Public' }]);
	});

	it('changes only the picture through the owner-authorized PATCH route', async () => {
		const sent: { method: string; path: string; body: unknown }[] = [];
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async (input) => {
				const request = input as Request;
				sent.push({
					method: request.method,
					path: new URL(request.url).pathname,
					body: await request.json()
				});

				return Response.json(playlist);
			}
		});

		await changePlaylistImage(api, playlistId, { imageIntentId: intentId });
		await expect(
			changePlaylistImage(api, playlistId, { imageIntentId: 'not-a-guid' })
		).rejects.toMatchObject({ status: 400 });

		expect(sent).toEqual([
			{
				method: 'PATCH',
				path: `/playlists/${playlistId}/image`,
				body: { imageIntentId: intentId }
			}
		]);
	});

	it('rejects invalid metadata and cover formats before contacting the API', async () => {
		let requests = 0;
		const api = createTypedApiClient({
			baseUrl: 'https://api.example',
			fetch: async () => {
				requests += 1;

				return Response.json(playlist);
			}
		});

		await expect(createPlaylist(api, { ...metadata, name: ' ' })).rejects.toMatchObject({
			status: 400
		});
		await expect(createPlaylist(api, { ...metadata, visibility: 'Unknown' })).rejects.toMatchObject(
			{ status: 400 }
		);
		await expect(
			reservePlaylistCover(api, {
				fileType: 'svg',
				contentType: 'image/svg+xml',
				expectedSizeBytes: 42
			})
		).rejects.toMatchObject({ status: 400 });
		expect(requests).toBe(0);
	});
});

describe('Playlist browser saves', () => {
	it('edits metadata without replacing the existing cover or creating another playlist', async () => {
		const paths: string[] = [];
		await savePlaylistDraft({
			request: async (input, options) => {
				paths.push(String(input));
				expect(options?.method).toBe('PUT');
				expect(JSON.parse(String(options?.body))).toEqual({
					name: 'Renamed',
					description: 'New description',
					visibility: 'Public'
				});

				return Response.json(playlist);
			},
			original: playlist,
			draft: { ...draft, name: 'Renamed', description: 'New description', visibility: 'Public' },
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(paths).toEqual([`/api/playlists/${playlistId}`]);
	});
	it('uploads a new cover, sends the full metadata, then changes the picture', async () => {
		const calls: { path: string; method?: string; cache?: RequestCache; body?: unknown }[] = [];
		const cover = new File(['picture'], 'cover.png', { type: 'image/png' });
		await savePlaylistDraft({
			request: async (input, options) => {
				const path = String(input);
				calls.push({
					path,
					method: options?.method,
					cache: options?.cache,
					body:
						path.startsWith('/api/') && options?.body !== undefined
							? JSON.parse(String(options.body))
							: undefined
				});
				if (path === '/api/playlists/upload-picture') {
					return Response.json({
						intentId,
						contentType: 'image/png',
						expiresInSeconds: 600,
						uploadUrl: 'https://storage.example/cover'
					});
				}

				return path.startsWith('https://')
					? new Response(null, { status: 200 })
					: Response.json(playlist);
			},
			original: playlist,
			draft: { ...draft, name: 'Renamed', visibility: 'Public', cover },
			signal: new AbortController().signal,
			isIllustrative: false
		});

		const playlistPath = `/api/playlists/${playlistId}`;
		expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
			'POST /api/playlists/upload-picture',
			'PUT https://storage.example/cover',
			`PUT ${playlistPath}`,
			`PATCH ${playlistPath}`,
			`undefined ${playlistPath}/cover?size=small`,
			`undefined ${playlistPath}/cover?size=medium`,
			`undefined ${playlistPath}/cover?size=large`
		]);
		expect(calls[2].body).toEqual({ name: 'Renamed', description: null, visibility: 'Public' });
		expect(calls[3].body).toEqual({ imageIntentId: intentId });
		// The cover keeps its URL, so every cached size is replaced with the new picture.
		expect(calls.slice(4).map((call) => call.cache)).toEqual(['reload', 'reload', 'reload']);
	});

	it('never submits illustrative playlists', async () => {
		let requests = 0;
		await expect(
			savePlaylistDraft({
				request: async () => {
					requests += 1;

					return Response.json(playlist);
				},
				draft,
				signal: new AbortController().signal,
				isIllustrative: true
			})
		).rejects.toMatchObject({ isUncertain: false });
		expect(requests).toBe(0);
	});

	it('creates an empty private playlist without reserving storage', async () => {
		const requests: string[] = [];
		const id = await savePlaylistDraft({
			request: async (input, options) => {
				requests.push(String(input));
				expect(JSON.parse(String(options?.body))).toEqual({
					name: draft.name,
					description: null,
					visibility: 'Private',
					pictureIntentId: null
				});

				return Response.json(playlist);
			},
			draft,
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(id).toBe(playlistId);
		expect(requests).toEqual(['/api/playlists']);
	});

	it('uploads a cover without credentials before confirming creation', async () => {
		const paths: string[] = [];
		const cover = new File(['picture'], 'cover.png', { type: 'image/png' });
		await savePlaylistDraft({
			request: async (input, options) => {
				paths.push(String(input));
				if (input === '/api/playlists/upload-picture') {
					return Response.json({
						intentId,
						contentType: 'image/png',
						expiresInSeconds: 600,
						uploadUrl: 'https://storage.example/cover'
					});
				}

				if (input === 'https://storage.example/cover') {
					expect(options).toMatchObject({
						method: 'PUT',
						credentials: 'omit',
						redirect: 'error',
						body: cover
					});

					return new Response(null, { status: 200 });
				}

				expect(JSON.parse(String(options?.body)).pictureIntentId).toBe(intentId);

				return Response.json(playlist);
			},
			draft: { ...draft, cover },
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(paths).toEqual([
			'/api/playlists/upload-picture',
			'https://storage.example/cover',
			'/api/playlists'
		]);
	});

	it('stops after a failed transfer and never creates or retries', async () => {
		const paths: string[] = [];
		await expect(
			savePlaylistDraft({
				request: async (input) => {
					paths.push(String(input));

					return input === '/api/playlists/upload-picture'
						? Response.json({
								intentId,
								contentType: 'image/png',
								expiresInSeconds: 600,
								uploadUrl: 'https://storage.example/cover'
							})
						: new Response(null, { status: 403 });
				},
				draft: { ...draft, cover: new File(['picture'], 'cover.png') },
				signal: new AbortController().signal,
				isIllustrative: false
			})
		).rejects.toThrow();
		expect(paths).toHaveLength(2);
	});

	it('marks a lost confirmation as uncertain without repeating the mutation', async () => {
		let requests = 0;
		await expect(
			savePlaylistDraft({
				request: async () => {
					requests += 1;
					throw new Error('Response lost after commit');
				},
				draft,
				signal: new AbortController().signal,
				isIllustrative: false
			})
		).rejects.toMatchObject({ isUncertain: true });
		expect(requests).toBe(1);
	});
});

describe('Playlist membership reconciliation', () => {
	it('reconciles a lost committed deletion through GET without a second DELETE', async () => {
		const methods: string[] = [];
		await removePlaylistSong({
			request: async (_input, options) => {
				methods.push(options?.method ?? 'GET');
				if (options?.method === 'DELETE') {
					throw new Error('Confirmation lost after commit');
				}

				return Response.json([{ id: intentId }]);
			},
			playlistId,
			trackId: secondId,
			signal: new AbortController().signal,
			isIllustrative: false
		});

		expect(methods).toEqual(['DELETE', 'GET']);
	});

	it('keeps an uncertain failure locked when reconciliation is unavailable', async () => {
		let requests = 0;
		await expect(
			removePlaylistSong({
				request: async () => {
					requests += 1;

					return new Response(null, { status: 503 });
				},
				playlistId,
				trackId: secondId,
				signal: new AbortController().signal,
				isIllustrative: false
			})
		).rejects.toMatchObject({ isUncertain: true });
		expect(requests).toBe(2);
	});

	it('does not turn a confirmed retained song into a successful removal', async () => {
		await expect(
			removePlaylistSong({
				request: async (_input, options) =>
					options?.method === 'DELETE'
						? new Response(null, { status: 500 })
						: Response.json([{ id: secondId }]),
				playlistId,
				trackId: secondId,
				signal: new AbortController().signal,
				isIllustrative: false
			})
		).rejects.toMatchObject({ isUncertain: false });
	});

	it('rejects fixtures, invalid IDs and permission failures without mutation retries', async () => {
		let requests = 0;
		const request: typeof fetch = async () => {
			requests += 1;

			return new Response(null, { status: 403 });
		};

		const options = {
			request,
			playlistId,
			trackId: secondId,
			signal: new AbortController().signal,
			isIllustrative: false
		};

		await expect(removePlaylistSong({ ...options, isIllustrative: true })).rejects.toMatchObject({
			isUncertain: false
		});
		await expect(removePlaylistSong({ ...options, trackId: 'sample' })).rejects.toMatchObject({
			isUncertain: false
		});
		expect(requests).toBe(0);
		await expect(removePlaylistSong(options)).rejects.toMatchObject({ isUncertain: false });
		expect(requests).toBe(1);
	});
});
