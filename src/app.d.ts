import type { SessionUser } from '#lib/types/auth';

declare global {
	namespace App {
		interface Locals {
			user: SessionUser | null;
			accessToken: string | null;
			accessTokenExpiresAt: number | null;
			isAdministrator: boolean;
		}
	}
}

export {};
