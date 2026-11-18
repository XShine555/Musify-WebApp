import type { PageServerLoad } from '#route-types/(app)/library';

import { requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';

export const load: PageServerLoad = async ({ parent, locals, url }) => {
	if (!isLayoutPreviewEnabled()) {
		requireUser(locals, url);
	}

	const layout = await parent();

	return { library: layout.playlists };
};
