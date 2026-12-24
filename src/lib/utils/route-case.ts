type RouteSegment = string | null;

type RoutePattern = readonly RouteSegment[];

// A null segment is a route parameter. Only static segments are matched without regard to case.
// The route test keeps this list in step with src/routes.
export const ROUTE_PATTERNS: readonly RoutePattern[] = [
	['admin'],
	['admin', 'activity-log'],
	['admin', 'albums'],
	['admin', 'playlists'],
	['admin', 'songs'],
	['admin', 'users'],
	['albums'],
	['albums', null],
	['albums', null, 'edit'],
	['albums', 'create'],
	['library'],
	['liked'],
	['mixes'],
	['mixes', null],
	['music'],
	['notifications'],
	['now-playing'],
	['playlists', null],
	['search'],
	['upload'],
	['user', null],
	['user', null, 'songs'],
	['api', 'admin', 'activity'],
	['api', 'admin', 'albums'],
	['api', 'admin', 'playlists'],
	['api', 'admin', 'tracks'],
	['api', 'admin', 'users'],
	['api', 'admin', null, null],
	['api', 'admin', null, null, 'deletion'],
	['api', 'admin', null, null, 'featured'],
	['api', 'admin', null, null, 'tracks'],
	['api', 'albums'],
	['api', 'albums', null],
	['api', 'albums', null, 'cover'],
	['api', 'albums', 'upload-picture'],
	['api', 'likes'],
	['api', 'likes', 'toggle'],
	['api', 'listens', null, 'progress'],
	['api', 'music'],
	['api', 'notifications'],
	['api', 'notifications', null, 'read'],
	['api', 'notifications', 'invitations'],
	['api', 'notifications', 'read-all'],
	['api', 'notifications', 'unread-count'],
	['api', 'playback', 'events'],
	['api', 'playback', 'queue'],
	['api', 'playlists'],
	['api', 'playlists', 'upload-picture'],
	['api', 'playlists', null],
	['api', 'playlists', null, 'albums', null],
	['api', 'playlists', null, 'cover'],
	['api', 'playlists', null, 'tracks'],
	['api', 'playlists', null, 'tracks', null],
	['api', 'search'],
	['api', 'search', 'albums'],
	['api', 'search', 'playlists'],
	['api', 'search', 'users'],
	['api', 'tracks', 'upload-picture'],
	['api', 'tracks', null],
	['api', 'tracks', null, 'coauthors'],
	['api', 'tracks', null, 'coauthors', null],
	['api', 'tracks', null, 'cover'],
	['api', 'tracks', null, 'stream'],
	['api', 'uploads', null],
	['auth'],
	['auth', 'callback'],
	['auth', 'login'],
	['auth', 'logout'],
	['health']
];

function countParameters(pattern: RoutePattern) {
	return pattern.filter((segment) => segment === null).length;
}

// Static routes win over parameter routes, as in SvelteKit.
const PATTERNS_BY_SPECIFICITY = [...ROUTE_PATTERNS].sort(
	(first, second) => countParameters(first) - countParameters(second)
);

/** Returns the path with its static segments in the canonical case, or null when no route matches. */
export function resolveRouteCase(pathname: string): string | null {
	const requestedSegments = pathname.split('/').slice(1);
	const hasTrailingSlash = requestedSegments.at(-1) === '';
	if (hasTrailingSlash) {
		requestedSegments.pop();
	}

	for (const pattern of PATTERNS_BY_SPECIFICITY) {
		if (pattern.length !== requestedSegments.length) {
			continue;
		}

		const matchesRoute = pattern.every((expectedSegment, index) => {
			if (expectedSegment === null) {
				return requestedSegments[index].length > 0;
			}

			return expectedSegment.toLowerCase() === requestedSegments[index].toLowerCase();
		});
		if (!matchesRoute) {
			continue;
		}

		const resolvedSegments = pattern.map((expectedSegment, index) => {
			return expectedSegment ?? requestedSegments[index];
		});
		const resolvedPath = `/${resolvedSegments.join('/')}`;

		return hasTrailingSlash ? `${resolvedPath}/` : resolvedPath;
	}

	return null;
}
