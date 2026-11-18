import type { LayoutServerLoad } from '#route-types';

export const load: LayoutServerLoad = ({ locals }) => ({ user: locals.user });
