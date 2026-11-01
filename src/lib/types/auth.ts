export interface SessionUser {
	sub: string;
	name: string;
	email: string;
	picture: string;
}

export interface Session {
	user: SessionUser;
	accessToken: string;
	refreshToken?: string;
	idToken: string;
	expiresAt: number;
}
