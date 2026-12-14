import type { PageServerLoad } from '#route-types/(app)/albums/create';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { streamData } from '#lib/server/stream';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { loadUserMusic } from '#lib/server/music';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	if (isIllustrativeRequest(locals)) {
		return {
			tracks: [
				['Hello', 243],
				['I Really Want to Stay at Your House', 247],
				['Substance', 214],
				["Day 'N' Nite", 221],
				['PERFuMITO NUEVO', 198],
				['Yung Lean – Ginseng Strip 2002', 143],
				['BZRP Music Sessions #56/66', 186],
				['Raging Wolf', 166]
			].map(([title, duration], index) => ({
				id: 'album-track-sample-' + index,
				title: String(title),
				artist: 'ZITADEL Admin',
				durationSeconds: Number(duration)
			}))
		};
	}

	const user = requireSignedInUser(locals, url);
	const tracks = loadUserMusic(
		createApiClient({ fetch, accessToken: locals.accessToken }),
		user.sub
	).then((uploaded) => uploaded.filter((track) => track.audioStatus === 'Completed'));

	return { tracks: streamData(tracks) };
};
