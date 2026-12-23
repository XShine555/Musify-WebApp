import type { PageServerLoad } from '#route-types/(app)/admin';
import { loadAdminOverview, requireAdminApi } from '#lib/server/admin';
import { streamData } from '#lib/server/stream';

export const load: PageServerLoad = async ({ locals, fetch }) => {
	const api = requireAdminApi({ locals, fetch });

	return { overview: streamData(loadAdminOverview(api)) };
};
