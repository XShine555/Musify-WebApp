import type { LayoutServerLoad } from '#route-types/(app)/admin';

import { resolveAdminSource } from '#lib/server/admin';
import { createApiClient } from '#lib/server/api';

// Each page loads only its own section; this gate keeps the 404 for non-administrators
// on every admin route, including pages without data.
export const load: LayoutServerLoad = async ({ locals, fetch }) => {
	resolveAdminSource(locals, () => createApiClient({ fetch, accessToken: locals.accessToken }));
};
