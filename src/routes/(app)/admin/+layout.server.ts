import type { LayoutServerLoad } from '#route-types/(app)/admin';

import { loadAdminCatalog } from '#lib/server/admin';

export const load: LayoutServerLoad = ({ locals }) => {
	return { admin: loadAdminCatalog(locals) };
};
