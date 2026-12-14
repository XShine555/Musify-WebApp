import { isAdminUser } from '#lib/data/admin';
import type { AdminUserOption } from '#lib/types/admin';
import { parseItemPage } from '#lib/utils/infinite-pages.svelte.ts';

export async function searchAdminUserOptions(
	text: string,
	signal: AbortSignal
): Promise<AdminUserOption[]> {
	const response = await fetch(`/api/admin/users?${new URLSearchParams({ q: text })}`, {
		cache: 'no-store',
		signal
	});

	if (!response.ok) {
		throw new Error(`The users could not be loaded (${response.status}).`);
	}

	return parseItemPage(await response.json(), isAdminUser).items.map(({ id, name }) => ({
		id,
		name
	}));
}
