# API

Set `API_BASE_URL` (normally `http://localhost:5111`). Server code creates an API client per request with that user's token, so headers are never shared between users. A route calls `requireUser`, then `createApiClient` and `unwrapApiResponse`.

`GET /api/tracks?q=...&page=1` is a protected passthrough: 401 without a session, private and non-cacheable.

## Regenerating the schema

`src/lib/api/schema.d.ts` is a standalone copy of the generated contract. With the backend running in Development:

```sh
npm run gen:api
```

It reads `API_BASE_URL` and requests `/openapi/v1.json`. OpenAPI TypeScript 7 needs TypeScript 5, so the script runs through `npm exec` with its own TypeScript 5.9.3 while the app keeps TypeScript 6. The first regeneration needs npm access and a running API. For the playback contract see [playback-queue.md](playback-queue.md).
