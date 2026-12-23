import type { LayoutServerLoad } from '#route-types/(app)/admin';
import { requireAdminApi } from '#lib/server/admin';

// Each page loads only its own section; this gate keeps the 404 for non-administrators
// on every admin route, including pages without data.
export const load: LayoutServerLoad = async ({ locals, fetch }) => {
	requireAdminApi({ locals, fetch });
};
