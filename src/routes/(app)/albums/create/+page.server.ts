import type { PageServerLoad } from '#route-types/(app)/albums/create';
import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadUserMusic } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		return {
			tracks: [
				['Space Song', 'Beach House', 320],
				['Aurora', 'Alex', 198],
				['Golden', 'Harry Styles', 208],
				['Midnight City', 'M83', 243],
				['Levitation', 'Beach House', 324]
			].map(([title, artist, duration], index) => ({
				id: 'album-track-sample-' + index,
				title: String(title),
				artist: String(artist),
				durationSeconds: Number(duration)
			}))
		};
	}
	const user = requireUser(locals, url);
	const tracks = await loadUserMusic(
		createApiClient({ fetch, accessToken: locals.accessToken }),
		user.sub
	);
	return { tracks: tracks.filter((track) => track.audioStatus === 'Completed') };
};
