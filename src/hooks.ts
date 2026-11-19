import type { Reroute } from '@sveltejs/kit/hooks';

type RouteSegment = string | null;

const routePatterns: RouteSegment[][] = [
	['albums'],
	['albums', 'create'],
	['explore'],
	['library'],
	['liked'],
	['music'],
	['playlists', null],
	['search'],
	['upload'],
	['user', null],
	['user', null, 'songs'],
	['api', 'albums'],
	['api', 'albums', null, 'cover'],
	['api', 'albums', 'upload-picture'],
	['api', 'likes'],
	['api', 'likes', 'toggle'],
	['api', 'listens', null, 'progress'],
	['api', 'playlists'],
	['api', 'playlists', 'upload-picture'],
	['api', 'playlists', null],
	['api', 'playlists', null, 'albums', null],
	['api', 'playlists', null, 'cover'],
	['api', 'playlists', null, 'tracks'],
	['api', 'playlists', null, 'tracks', null],
	['api', 'search'],
	['api', 'search', 'users'],
	['api', 'tracks'],
	['api', 'tracks', 'upload-picture'],
	['api', 'tracks', null],
	['api', 'tracks', null, 'cover'],
	['api', 'tracks', null, 'stream'],
	['api', 'uploads', null],
	['auth'],
	['auth', 'callback'],
	['auth', 'login'],
	['auth', 'logout'],
	['health']
];

export const reroute: Reroute = ({ url }) => {
	const requestedSegments = url.pathname.split('/').slice(1);
	const hasTrailingSlash = requestedSegments.at(-1) === '';
	if (hasTrailingSlash) {
		requestedSegments.pop();
	}

	for (const routePattern of routePatterns) {
		if (routePattern.length !== requestedSegments.length) {
			continue;
		}

		const matchesRoute = routePattern.every((expectedSegment, index) => {
			if (expectedSegment === null) {
				return requestedSegments[index].length > 0;
			}

			return expectedSegment.toLowerCase() === requestedSegments[index].toLowerCase();
		});

		if (matchesRoute) {
			const resolvedSegments = routePattern.map((expectedSegment, index) => {
				return expectedSegment ?? requestedSegments[index];
			});
			const resolvedPath = `/${resolvedSegments.join('/')}`;

			return hasTrailingSlash ? `${resolvedPath}/` : resolvedPath;
		}
	}
};
