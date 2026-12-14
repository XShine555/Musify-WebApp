import { error } from '@sveltejs/kit';

import type { PageServerLoad, Actions } from '#route-types/(app)/user/[id]';
import { createApiClient, requireSignedInUser } from '#lib/server/api';
import { isIllustrativeRequest } from '#lib/server/demo-session';
import { requireSameOrigin } from '#lib/server/endpoint';
import { streamData } from '#lib/server/stream';
import { loadProfile, setFollowing } from '#lib/server/profile';
import { createProfileLayoutFixture } from '#lib/server/discovery-layout-fixture';

export const load: PageServerLoad = async ({ locals, params, fetch }) => {
	if (isIllustrativeRequest(locals)) {
		return { profile: createProfileLayoutFixture(params.id) };
	}

	const viewer = locals.user;

	return {
		profile: streamData(
			loadProfile(
				createApiClient({ fetch, accessToken: locals.accessToken }),
				params.id,
				viewer?.sub ?? null
			)
		)
	};
};

export const actions: Actions = {
	follow: async ({ locals, params, request, fetch, url }) => {
		const user = requireSignedInUser(locals, url);
		requireSameOrigin({ request, url });

		const form = await request.formData();
		const following = form.get('following');
		if (following !== 'true' && following !== 'false') {
			error(400, 'Invalid follow request.');
		}

		await setFollowing(createApiClient({ fetch, accessToken: locals.accessToken }), {
			viewerId: user.sub,
			userId: params.id,
			following: following === 'true'
		});

		return { saved: true };
	}
};
