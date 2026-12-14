import type { PageServerLoad } from '#route-types/(app)/notifications';
import { requireSignedInUser } from '#lib/server/api';
import { isIllustrativeRequest } from '#lib/server/demo-session';

export const load: PageServerLoad = ({ locals, url }) => {
	if (!isIllustrativeRequest(locals)) {
		requireSignedInUser(locals, url);
	}
};
