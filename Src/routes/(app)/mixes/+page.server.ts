import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from '#route-types/(app)/mixes';

import { resolveTheme, themeHref } from '#lib/theme/navigation';
import { createApiClient, requireUser, unwrapApiResponse } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { createMixesLayoutFixture } from '#lib/server/home-layout-fixture';

export const load: PageServerLoad = async ({ locals, fetch, url }) => {
	const theme = resolveTheme(url);
	const openFirstMix = (mixId?: string) => {
		if (mixId) {
			redirect(307, themeHref(`/mixes/${encodeURIComponent(mixId)}`, theme));
		}

		redirect(307, themeHref('/', theme));
	};

	if (isLayoutPreviewEnabled() && !locals.user) {
		openFirstMix(createMixesLayoutFixture()[0]?.id);
	}

	requireUser(locals, url);
	const api = createApiClient({ fetch, accessToken: locals.accessToken });
	const mixes = unwrapApiResponse(await api.GET('/mixes', { cache: 'no-store' }));
	openFirstMix(Array.isArray(mixes) ? mixes[0]?.id : undefined);
};
