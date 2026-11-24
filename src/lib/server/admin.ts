import { error } from '@sveltejs/kit';

import { isDemoMode } from '#lib/server/config';
import { createAdminLayoutFixture } from '#lib/server/admin-layout-fixture';
import type { AdminCatalog } from '#lib/types/admin';

// The backend has no administration contract or role claim yet. Until it does, the admin area is a
// development-only illustration and every real session or production build gets a plain 404.
export function isAdminPreviewAvailable(locals: { user: unknown }): boolean {
	return isDemoMode() && !locals.user;
}

export function loadAdminCatalog(locals: { user: unknown }): AdminCatalog {
	if (!isAdminPreviewAvailable(locals)) {
		error(404, 'Not found');
	}

	return createAdminLayoutFixture();
}
