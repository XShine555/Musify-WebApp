# API

Configure `API_BASE_URL`, normally `http://localhost:5111`. Example server `load`:

```ts
import type { PageServerLoad } from '#route-types/(app)';

import { createApiClient, requireUser, unwrapApiResponse } from '#lib/server/api';

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
	requireUser(locals, url);

	const apiClient = createApiClient({ fetch, accessToken: locals.accessToken });
	const trackResponse = await apiClient.GET('/tracks', {
		params: { query: { pageNumber: 1, pageSize: 24 } }
	});

	return { tracks: unwrapApiResponse(trackResponse) };
};
```

`GET /api/tracks?q=indie&page=1` is a protected example: it returns 401 without a session, calls the API with the server-held token, and marks the response private and non-cacheable. The API client is created per request to avoid sharing headers between users.

`src/lib/api/schema.d.ts` is a standalone copy of the existing generated contract. Update it from the backend running in Development mode:

```sh
npm run gen:api
```

The script reads `API_BASE_URL` and requests `/openapi/v1.json`. OpenAPI TypeScript 7 requires TypeScript 5; it runs through `npm exec` with its own TypeScript 5.9.3 while the application keeps TypeScript 6. Peer dependencies are not forced. The first regeneration requires npm access and a running API.
