import type { PageServerLoad } from '#route-types/(app)/admin';
import { loadAdminOverview, resolveAdminSource } from '#lib/server/admin';
import { streamData } from '#lib/server/stream';
import { createApiClient } from '#lib/server/api';

export const load: PageServerLoad = async ({ locals, fetch }) => {
	const source = resolveAdminSource(locals, () =>
		createApiClient({ fetch, accessToken: locals.accessToken })
	);

	if (source.kind === 'preview') {
		const { totals, activity, storage } = source.catalog;

		return { overview: { totals, activity, storage } };
	}

	return { overview: streamData(loadAdminOverview(source.api)) };
};
