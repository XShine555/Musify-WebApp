import { redirect } from '@sveltejs/kit';

import type { PageServerLoad } from '#route-types/auth';
import { isAuthConfigured } from '#lib/server/config';
import { safeReturnTo } from '#lib/server/return-to';

export const load: PageServerLoad = ({ locals, url }) => {
	const returnTo = safeReturnTo(url.searchParams.get('returnTo'));
	if (locals.user) {
		redirect(303, returnTo);
	}

	return { configured: isAuthConfigured(), returnTo };
};
