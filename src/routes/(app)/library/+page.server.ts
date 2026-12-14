import type { PageServerLoad } from '#route-types/(app)/library';
import { requireSignedInUser } from '#lib/server/api';
import { isDemoMode } from '#lib/server/config';

export const load: PageServerLoad = ({ locals, url }) => {
	if (!isDemoMode()) {
		requireSignedInUser(locals, url);
	}
};
