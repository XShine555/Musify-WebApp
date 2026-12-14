import type { PageServerLoad } from '#route-types/(app)/notifications';

import { requireUser } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';

export const load: PageServerLoad = ({ locals, url }) => {
	if (!isDemoMode() || locals.user) {
		requireUser(locals, url);
	}
};
