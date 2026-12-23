import type { PageServerLoad } from '#route-types/(app)/notifications';
import { requireSignedInUser } from '#lib/server/api';

export const load: PageServerLoad = ({ locals, url }) => {
	requireSignedInUser(locals, url);
};
