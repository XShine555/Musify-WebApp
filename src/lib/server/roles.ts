const ZITADEL_ROLES_CLAIM = 'urn:zitadel:iam:org:project:roles';
const ADMINISTRATOR_ROLE = 'administrator';
const JWT_PART_COUNT = 3;

function readJwtPayload(accessToken: string): unknown {
	const parts = accessToken.split('.');
	if (parts.length !== JWT_PART_COUNT || !parts[1]) {
		return null;
	}

	try {
		return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
	} catch {
		return null;
	}
}

// The API authorizes every admin request with the same claim, so this only decides what the
// WebApp shows. The token came straight from Zitadel's token endpoint and is not re-verified here.
// The claim is an object whose keys are role names, for example {"administrator":{"<orgId>":"..."}}.
export function hasAdministratorRole(accessToken: string | null): boolean {
	if (!accessToken) {
		return false;
	}

	const payload = readJwtPayload(accessToken);
	if (typeof payload !== 'object' || payload === null) {
		return false;
	}

	const roles: unknown = Reflect.get(payload, ZITADEL_ROLES_CLAIM);
	if (typeof roles !== 'object' || roles === null || Array.isArray(roles)) {
		return false;
	}

	return Object.hasOwn(roles, ADMINISTRATOR_ROLE);
}
