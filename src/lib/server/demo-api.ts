/**
 * Answers the API requests of the development demo from sample data, so pages and endpoints run
 * their real code without a backend. Favorites, follows and read notifications last until the dev
 * server restarts; every other change is refused, as nothing can be saved.
 */
import type { components } from '#lib/api/schema';
import {
	ADMIN_ACTIVITY,
	ADMIN_ALBUMS,
	ADMIN_PLAYLISTS,
	ADMIN_STORAGE,
	ADMIN_TRACKS,
	adminCollectionTracks,
	ALBUMS,
	albumTracks,
	FAVORITE_TRACKS,
	FEATURED_PLAYLIST,
	GENRE_OPTIONS,
	LISTENING_STATS,
	MIXES,
	NOTIFICATIONS,
	PENDING_COAUTHORS,
	PLAYLISTS,
	RECENT_TRACKS,
	TRACKS,
	USERS,
	withAddedDates
} from '#lib/server/demo-catalog';
import { DEMO_USER } from '#lib/server/demo-session';

type Schemas = components['schemas'];
type DemoRequest = { id: string; query: URLSearchParams; body: Record<string, unknown> };
/** Returns the body of the answer, `null` for an empty one or `undefined` when nothing matches. */
type Handler = (request: DemoRequest) => unknown;

const likedIds = new Set(FAVORITE_TRACKS.map((track) => track.id));
const followedIds = new Set<string>();
const readNotificationIds = new Set(
	NOTIFICATIONS.filter((notification) => notification.readAt).map(({ id }) => id)
);

function paginate<Item>(items: readonly Item[], query: URLSearchParams) {
	const pageNumber = Number(query.get('pageNumber') ?? 1);
	const pageSize = Number(query.get('pageSize') ?? 25);
	const end = pageNumber * pageSize;

	return {
		items: items.slice(end - pageSize, end),
		pageNumber,
		pageSize,
		pageCount: Math.ceil(items.length / pageSize),
		totalItemCount: items.length,
		hasNextPage: end < items.length,
		hasPreviousPage: pageNumber > 1
	};
}

/** Whether each typed word appears in one of the texts, as the API searches. */
function matchesText(search: string | null, texts: readonly (string | null)[]): boolean {
	const content = texts.join(' ').toLowerCase();

	return (search ?? '')
		.toLowerCase()
		.split(/\s+/)
		.every((word) => content.includes(word));
}

function filterTracks(
	tracks: readonly Schemas['TrackResponse'][],
	query: URLSearchParams,
	search: string | null
) {
	const genre = query.get('genre');
	const audioStatus = query.get('audioStatus');

	return tracks.filter(
		(track) =>
			(!genre || track.tags.some((tag) => tag === genre)) &&
			(!audioStatus || track.audioStatus === audioStatus) &&
			matchesText(search, [track.title, track.artist, ...track.tags])
	);
}

function describeNotifications(): Schemas['NotificationResponse'][] {
	return NOTIFICATIONS.map((notification) => ({
		...notification,
		readAt: readNotificationIds.has(notification.id)
			? (notification.readAt ?? notification.createdAt)
			: null
	}));
}

function listCoauthors(trackId: string): Schemas['CoAuthorMembersResponse'] | undefined {
	const track = TRACKS.find((candidate) => candidate.id === trackId);

	if (!track) {
		return undefined;
	}

	const pending = USERS.filter((user) => user.name === PENDING_COAUTHORS[trackId]);
	const invitation = {
		invitedByUserId: track.ownerUserId,
		invitedAt: track.createdAt,
		acceptedAt: null
	};

	return {
		items: [
			...track.coAuthors.map((member) => ({
				...invitation,
				...member,
				status: 'Accepted' as const
			})),
			...pending.map(({ id, name }) => ({
				...invitation,
				userId: id,
				name,
				status: 'Pending' as const
			}))
		]
	};
}

function countFollowers(userId: string): number {
	return 2418 + Number(followedIds.has(userId));
}

function toggleMember(members: Set<string>, id: string): boolean {
	if (members.delete(id)) {
		return false;
	}

	members.add(id);

	return true;
}

const HANDLERS: Partial<Record<string, Handler>> = {
	'GET /tracks': ({ query }) =>
		paginate(
			filterTracks(TRACKS, query, query.get('name')).map((track) => ({ track })),
			query
		),
	'GET /tracks/users/:id': ({ id, query }) =>
		paginate(
			filterTracks(
				TRACKS.filter((track) => track.ownerUserId === id),
				query,
				query.get('search')
			),
			query
		),
	'GET /tracks/:id/co-authors': ({ id }) => listCoauthors(id),
	'GET /likes': ({ query }) =>
		paginate(withAddedDates(TRACKS.filter((track) => likedIds.has(track.id))), query),
	'POST /likes/toggle': ({ body }) => toggleMember(likedIds, String(body.trackId)),
	'GET /genres/available': () => GENRE_OPTIONS,

	'GET /albums': ({ query }) =>
		paginate(
			ALBUMS.filter((album) => matchesText(query.get('title'), [album.title])).map((album) => ({
				album
			})),
			query
		),
	'GET /albums/users/:id': ({ id, query }) =>
		paginate(
			ALBUMS.filter((album) => album.ownerUserId === id),
			query
		),
	'GET /albums/:id': ({ id }) => ALBUMS.find((album) => album.id === id),
	'GET /albums/:id/tracks': ({ id, query }) => paginate(albumTracks(id), query),

	'GET /mixes': () => MIXES,
	'GET /mixes/:id': ({ id }) => MIXES.find((mix) => mix.id === id),

	'GET /playlists': ({ query }) =>
		paginate(
			PLAYLISTS.map((item) => item.playlist).filter(
				({ name, visibility }) => visibility === 'Public' && matchesText(query.get('name'), [name])
			),
			query
		),
	'GET /playlists/featured': (): Schemas['FeaturedPlayListResponse'] => ({
		playList: {
			...FEATURED_PLAYLIST.playlist,
			description: 'Synth-pop, dreamy indie and electronic sounds for late-night drives.'
		},
		durationSeconds: FEATURED_PLAYLIST.tracks.reduce(
			(total, track) => total + Number(track.duration),
			0
		),
		mostPlayedTracks: FEATURED_PLAYLIST.tracks.slice(0, 5)
	}),
	'GET /playlists/users/:id': ({ id, query }) =>
		paginate(
			PLAYLISTS.map((item) => item.playlist).filter((playlist) => playlist.ownerUserId === id),
			query
		),
	'GET /playlists/:id': ({ id }) => PLAYLISTS.find((item) => item.playlist.id === id)?.playlist,
	'GET /playlists/:id/tracks': ({ id, query }) =>
		paginate(PLAYLISTS.find((item) => item.playlist.id === id)?.tracks ?? [], query),

	'GET /users': ({ query }) =>
		paginate(
			USERS.filter((user) => matchesText(query.get('usernameSearch'), [user.name])).map(
				(user): Schemas['UserSummaryResponse'] => ({
					...user,
					followersCount: countFollowers(user.id),
					isFollowedByViewer: followedIds.has(user.id)
				})
			),
			query
		),
	'GET /users/:id': ({ id }) => USERS.find((user) => user.id === id),
	'GET /users/:id/profile': ({ id }) => {
		const user = USERS.find((candidate) => candidate.id === id);

		return (
			user && {
				...user,
				followersCount: countFollowers(id),
				followingCount: 318,
				isFollowing: followedIds.has(id),
				canViewFollowers: true
			}
		);
	},
	'POST /users/:id/follow': ({ id }) => {
		followedIds.add(id);

		return null;
	},
	'DELETE /users/:id/follow': ({ id }) => {
		followedIds.delete(id);

		return null;
	},
	'GET /users/:id/listening-history': () => RECENT_TRACKS,
	'GET /users/:id/listening-stats': () => LISTENING_STATS,

	'GET /notifications': ({ query }) => paginate(describeNotifications(), query),
	'GET /notifications/unread-count': () => ({
		count: NOTIFICATIONS.length - readNotificationIds.size
	}),
	'POST /notifications/read-all': () => {
		NOTIFICATIONS.forEach(({ id }) => readNotificationIds.add(id));

		return null;
	},
	'POST /notifications/:id/read': ({ id }) => {
		readNotificationIds.add(id);

		return null;
	},

	'GET /admin/overview': () => ({
		trackCount: 1284,
		playListCount: 316,
		albumCount: 94,
		recentActivity: ADMIN_ACTIVITY
	}),
	'GET /admin/storage': () => ADMIN_STORAGE,
	'GET /admin/tracks': ({ query }) => {
		const owners = query.getAll('ownerUserId');
		const genre = query.get('genre');

		return paginate(
			ADMIN_TRACKS.filter(
				(track) =>
					(!owners.length || owners.includes(track.ownerUserId)) &&
					(!genre || track.tags.some((tag) => tag === genre)) &&
					query.get('status') !== 'Draft' &&
					matchesText(query.get('search'), [track.title, track.ownerName, ...track.tags])
			),
			query
		);
	},
	'GET /admin/playlists': ({ query }) =>
		paginate(
			ADMIN_PLAYLISTS.filter(({ name, ownerName }) =>
				matchesText(query.get('search'), [name, ownerName])
			),
			query
		),
	'GET /admin/playlists/:id/tracks': ({ id }) =>
		adminCollectionTracks(ADMIN_PLAYLISTS.find((playlist) => playlist.id === id)),
	'GET /admin/albums': ({ query }) =>
		paginate(
			ADMIN_ALBUMS.filter(({ title, ownerName }) =>
				matchesText(query.get('search'), [title, ownerName])
			),
			query
		),
	'GET /admin/albums/:id/tracks': ({ id }) =>
		adminCollectionTracks(ADMIN_ALBUMS.find((album) => album.id === id)),
	'GET /admin/users': ({ query }) =>
		paginate(
			USERS.filter((user) => matchesText(query.get('search'), [user.name, user.id])).map(
				(user): Schemas['AdminUserResponse'] => ({
					...user,
					role: user.id === DEMO_USER.sub ? 'Administrator' : 'Listener'
				})
			),
			query
		),
	'GET /admin/activity': ({ query }) =>
		paginate(
			ADMIN_ACTIVITY.filter((entry) =>
				matchesText(query.get('search'), [entry.resourceName, entry.actorName, entry.reason])
			),
			query
		)
};

/** Finds the handler of a path, trying the routes without an id first, and reads that id. */
function findHandler(method: string, pathname: string): { handler?: Handler; id: string } {
	const segments = pathname.split('/').slice(1).map(decodeURIComponent);
	const literal = HANDLERS[`${method} /${segments.join('/')}`];

	if (literal) {
		return { handler: literal, id: '' };
	}

	for (const [index, id] of segments.entries()) {
		const handler = HANDLERS[`${method} /${segments.with(index, ':id').join('/')}`];

		if (handler !== undefined) {
			return { handler, id };
		}
	}

	return { id: '' };
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
	const text = await request.text();

	return text ? JSON.parse(text) : {};
}

export async function answerDemoRequest(request: Request): Promise<Response> {
	const { pathname, searchParams } = new URL(request.url);

	// An empty picture makes the page draw its own cover placeholder.
	if (pathname.endsWith('/cover')) {
		return new Response(new Uint8Array(), { headers: { 'Content-Type': 'image/png' } });
	}

	const { handler, id } = findHandler(request.method, pathname);

	if (!handler) {
		return request.method === 'GET'
			? Response.json({ title: 'Not found' }, { status: 404 })
			: Response.json({ title: 'The demo saves nothing.' }, { status: 403 });
	}

	const answer = handler({ id, query: searchParams, body: await readBody(request) });

	if (answer === null) {
		return new Response(null, { status: 204 });
	}

	return answer === undefined
		? Response.json({ title: 'Not found' }, { status: 404 })
		: Response.json(answer);
}
