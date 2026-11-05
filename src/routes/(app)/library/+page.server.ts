import type { PageServerLoad } from '#route-types/(app)/library';

export const load: PageServerLoad = async ({ parent }) => {
	const layout = await parent();
	return { library: layout.playlists };
};
