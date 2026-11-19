import { error } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from '#route-types/(app)/user/[id]';

import { createApiClient, requireUser } from '#lib/server/api';
import { isLayoutPreviewEnabled } from '#lib/server/config';
import { loadProfile, setFollowing } from '#lib/server/profile';
import { createProfileLayoutFixture } from '#lib/server/discovery-layout-fixture';

export const load: PageServerLoad = async ({ locals, params, fetch, url }) => {
	if (isLayoutPreviewEnabled() && !locals.user) {
		return { profile: createProfileLayoutFixture(params.id) };
	}

	const viewer = locals.user;

	return {
		profile: await loadProfile(
			createApiClient({ fetch, accessToken: locals.accessToken }),
			params.id,
			viewer?.sub ?? null
		)
	};
};

export const actions: Actions = {
	follow: async ({ locals, params, request, fetch, url }) => {
		const user = requireUser(locals, url);
		if (request.headers.get('origin') !== url.origin) {
			error(403, 'Invalid request origin.');
		}

		const form = await request.formData();
		const following = form.get('following');
		if (following !== 'true' && following !== 'false') {
			error(400, 'Invalid follow request.');
		}

		await setFollowing(
			createApiClient({ fetch, accessToken: locals.accessToken }),
			user.sub,
			params.id,
			following === 'true'
		);

		return { saved: true };
	}
};
