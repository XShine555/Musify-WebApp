import type { PageServerLoad } from '#route-types/(app)/library';

import { requireUser } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';

export const load: PageServerLoad = async ({ parent, locals, url }) => {
	if (!isDemoMode()) {
		requireUser(locals, url);
	}

	const layout = await parent();

	return { library: layout.playlists };
};
